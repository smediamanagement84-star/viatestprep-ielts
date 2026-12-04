const crypto = require('crypto');
const { restRequest } = require('./supabaseAdmin');

const VALID_ERROR_TYPES = new Set([
  'wrong_answer',
  'typo',
  'broken_audio',
  'unclear_question',
  'missing_content',
  'other',
  'general error',
]);

const VALID_WORKFLOW_STATUSES = new Set([
  'open',
  'triaged',
  'in_progress',
  'resolved',
  'dismissed',
]);

const SEVERITY_RANK = { low: 1, medium: 2, high: 3, critical: 4 };

function clip(v, n) {
  return String(v == null ? '' : v).trim().slice(0, n);
}

function normalizeErrorType(raw) {
  const s = clip(raw, 80);
  if (!s) return 'other';
  const lower = s.toLowerCase();
  if (!VALID_ERROR_TYPES.has(lower)) return null;
  return lower === 'general error' ? 'other' : lower;
}

function computeAutoSeverity(errorType, reportCount = 1) {
  const t = String(errorType || 'other').toLowerCase();
  let base = 'medium';
  if (t === 'broken_audio' || t === 'wrong_answer' || t === 'missing_content') {
    base = 'high';
  } else if (t === 'typo') {
    base = 'low';
  }
  if (Number(reportCount) >= 3) return 'critical';
  return base;
}

function maxSeverity(a, b) {
  const ra = SEVERITY_RANK[a] || 2;
  const rb = SEVERITY_RANK[b] || 2;
  return ra >= rb ? (a || 'medium') : (b || 'medium');
}

function makeAuditEntry(actor, action, details = {}) {
  return {
    at: new Date().toISOString(),
    actor: clip(actor || 'system', 120),
    action: clip(action || 'update', 60),
    ...details,
  };
}

function computeSubmissionFingerprint({ studentId, section, label, questionRef, errorType, description }) {
  const raw = [studentId, section, label, questionRef, errorType, description]
    .map((x) => String(x || '').trim().toLowerCase())
    .join('|');
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
}

async function sendWebhookWithRetry(targetWebhook, payload, retries = 2) {
  if (!targetWebhook || !String(targetWebhook).startsWith('http')) return false;
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      const res = await fetch(targetWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) return true;
      if (res.status < 500 && res.status !== 429) {
        console.error(`Dev webhook non-retryable status ${res.status}`);
        return false;
      }
      console.error(`Dev webhook attempt ${attempt} failed with status ${res.status}`);
    } catch (err) {
      console.error(`Dev webhook attempt ${attempt} error:`, err && err.message ? err.message : err);
    }
    if (attempt <= retries) {
      await new Promise((r) => setTimeout(r, 250 * attempt));
    }
  }
  return false;
}

async function syncNotificationForReport(reportId, devStatus = 'READ') {
  if (!reportId) return;
  try {
    const now = new Date().toISOString();
    const byReportId = await restRequest('system_notifications', {
      method: 'GET',
      query: `?meta->>reportId=eq.${encodeURIComponent(reportId)}&select=id,dev_status`,
    }).catch(() => []);
    const byLegacyId = await restRequest('system_notifications', {
      method: 'GET',
      query: `?meta->>id=eq.${encodeURIComponent(reportId)}&select=id,dev_status`,
    }).catch(() => []);

    const ids = Array.from(new Set([...(byReportId || []), ...(byLegacyId || [])].map((n) => n.id).filter(Boolean)));
    for (const notifId of ids) {
      await restRequest('system_notifications', {
        method: 'PATCH',
        query: `?id=eq.${encodeURIComponent(notifId)}`,
        body: { dev_status: devStatus, read_at: now },
      }).catch((e) => console.error('syncNotificationForReport PATCH error:', e && e.message));
    }
  } catch (err) {
    console.error('syncNotificationForReport error:', err && err.message ? err.message : err);
  }
}

async function syncReportForNotification(notifId, devStatus, actor = 'owner') {
  if (!notifId) return;
  const upper = String(devStatus || '').toUpperCase();
  if (upper !== 'READ' && upper !== 'FIXED' && upper !== 'RESOLVED') return;
  try {
    const rows = await restRequest('system_notifications', {
      method: 'GET',
      query: `?id=eq.${encodeURIComponent(notifId)}&select=id,meta&limit=1`,
    }).catch(() => []);
    const notif = rows && rows[0];
    const reportId = notif && notif.meta && (notif.meta.reportId || notif.meta.id);
    if (!reportId) return;

    const existingRows = await restRequest('error_reports', {
      method: 'GET',
      query: `?id=eq.${encodeURIComponent(reportId)}&select=id,status,workflow_status,audit_log&limit=1`,
    }).catch(() => []);
    const existing = existingRows && existingRows[0];
    if (!existing || existing.status === 'resolved' || existing.status === 'dismissed') return;

    const now = new Date().toISOString();
    const audit = Array.isArray(existing.audit_log) ? existing.audit_log.slice() : [];
    audit.push(makeAuditEntry(actor, 'resolved_via_dev_console', { devStatus: upper, notifId }));

    await restRequest('error_reports', {
      method: 'PATCH',
      query: `?id=eq.${encodeURIComponent(reportId)}`,
      body: {
        status: 'resolved',
        workflow_status: 'resolved',
        resolved_by: actor,
        resolved_at: now,
        updated_at: now,
        audit_log: audit,
      },
    }).catch((e) => console.error('syncReportForNotification PATCH error:', e && e.message));
  } catch (err) {
    console.error('syncReportForNotification error:', err && err.message ? err.message : err);
  }
}

module.exports = {
  VALID_WORKFLOW_STATUSES,
  clip,
  normalizeErrorType,
  computeAutoSeverity,
  maxSeverity,
  makeAuditEntry,
  computeSubmissionFingerprint,
  sendWebhookWithRetry,
  syncNotificationForReport,
  syncReportForNotification,
};
