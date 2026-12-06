const { restRequest, getStudentById, hasServiceRoleKey } = require('./_lib/supabaseAdmin');
const { getCaller } = require('./_lib/callerAuth');
const {
  VALID_WORKFLOW_STATUSES,
  clip,
  normalizeErrorType,
  computeAutoSeverity,
  maxSeverity,
  makeAuditEntry,
  sendWebhookWithRetry,
  syncNotificationForReport,
} = require('./_lib/reportTriage');

function isPreviewWithoutDb() {
  return !hasServiceRoleKey() && !process.env.VERCEL;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Owner-Key, X-Session-Token');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    // 1. POST: Student / Guest / Owner Submits Error Report
    if (req.method === 'POST') {
      let {
        studentId,
        studentName,
        consultancyId,
        section,
        label,
        errorType,
        description,
        questionRef,
        pageUrl,
        userAgent,
        appContext,
        devWebhookUrl,
      } = req.body || {};

      const caller = getCaller(req);
      // Who a report is "from" comes from the verified session, never from
      // the request body - otherwise anyone could file reports as any
      // student into any consultancy's inbox.
      if (caller && caller.role === 'student') {
        studentId = caller.id;
        consultancyId = 'default_consultancy';
        try {
          const st = await getStudentById(caller.id);
          if (st) {
            studentName = st.name || studentName;
            consultancyId = st.consultancy_id || 'default_consultancy';
          }
        } catch (e) {}
      } else if (!caller || caller.role !== 'owner') {
        studentId = 'demo_student';
        consultancyId = 'default_consultancy';
      }

      studentName = clip(studentName, 120) || 'Student';
      section = clip(section, 120) || 'General Practice';
      label = clip(label, 200) || 'Test Question';
      description = clip(description, 2000);
      questionRef = clip(questionRef, 300);
      pageUrl = clip(pageUrl, 500);
      userAgent = clip(userAgent || req.headers['user-agent'] || '', 300);

      const normalizedType = normalizeErrorType(errorType);
      if (!normalizedType) {
        return res.status(400).json({ ok: false, success: false, error: 'Invalid errorType provided.' });
      }
      if (!description) {
        return res.status(400).json({ ok: false, success: false, error: 'Please describe the issue.' });
      }

      const safeContext = appContext && typeof appContext === 'object' && !Array.isArray(appContext)
        ? appContext
        : {};
      const actor = (caller && caller.role) ? `${caller.role}:${caller.id || 'owner'}` : 'guest';
      const nowIso = new Date().toISOString();

      // In local/AI Studio preview without a service role key, skip Supabase calls
      // and return previewMode so the UI stores reports locally without server errors.
      // Production (Vercel) still strictly requires SUPABASE_SERVICE_ROLE_KEY.
      if (isPreviewWithoutDb()) {
        const previewSeverity = computeAutoSeverity(normalizedType, 1);
        const previewId = 'rep_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
        const previewReport = {
          id: previewId,
          student_id: studentId || 'demo_student',
          student_name: studentName,
          consultancy_id: consultancyId || 'default_consultancy',
          section,
          label,
          error_type: normalizedType,
          description,
          question_ref: questionRef,
          status: 'open',
          workflow_status: 'open',
          severity: previewSeverity,
          duplicate_of: null,
          report_count: 1,
          page_url: pageUrl || null,
          user_agent: userAgent || null,
          app_context: safeContext,
          audit_log: [makeAuditEntry(actor, 'created', { severity: previewSeverity, previewMode: true })],
          resolution_note: '',
          created_at: nowIso,
          updated_at: nowIso,
        };
        return res.status(200).json({
          ok: true,
          success: true,
          previewMode: true,
          report: previewReport,
          primaryReportId: previewId,
        });
      }

      // Dedupe 1: 30-second double-click / retry idempotency check
      const thirtySecsAgo = new Date(Date.now() - 30000).toISOString();
      try {
        const recent = await restRequest('error_reports', {
          method: 'GET',
          query: `?student_id=eq.${encodeURIComponent(studentId || 'demo_student')}&question_ref=eq.${encodeURIComponent(questionRef)}&created_at=gte.${encodeURIComponent(thirtySecsAgo)}&order=created_at.desc&limit=5`,
        });
        const exactMatch = (recent || []).find((r) => String(r.description || '').trim() === description);
        if (exactMatch) {
          return res.status(200).json({ ok: true, success: true, deduplicated: true, report: exactMatch });
        }
      } catch (e) {
        // Non-fatal: proceed to insert
      }

      // Dedupe 2: Group repeated open reports for the same question/section/type
      let primaryReport = null;
      if (questionRef || label !== 'Test Question') {
        try {
          const openMatches = await restRequest('error_reports', {
            method: 'GET',
            query: `?section=eq.${encodeURIComponent(section)}&label=eq.${encodeURIComponent(label)}&question_ref=eq.${encodeURIComponent(questionRef)}&error_type=eq.${encodeURIComponent(normalizedType)}&duplicate_of=is.null&status=in.(open,triaged,in_progress)&order=created_at.asc&limit=1`,
          });
          if (openMatches && openMatches.length) {
            primaryReport = openMatches[0];
          }
        } catch (e) {}
      }

      const initialSeverity = computeAutoSeverity(normalizedType, 1);
      const reportId = 'rep_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);

      const reportData = {
        id: reportId,
        student_id: studentId || 'demo_student',
        student_name: studentName,
        consultancy_id: consultancyId || 'default_consultancy',
        section,
        label,
        error_type: normalizedType,
        description,
        question_ref: questionRef,
        status: primaryReport ? 'duplicate' : 'open',
        workflow_status: primaryReport ? 'triaged' : 'open',
        severity: initialSeverity,
        duplicate_of: primaryReport ? primaryReport.id : null,
        report_count: 1,
        page_url: pageUrl || null,
        user_agent: userAgent || null,
        app_context: safeContext,
        audit_log: [
          makeAuditEntry(actor, primaryReport ? 'grouped_duplicate' : 'created', {
            severity: initialSeverity,
            duplicateOf: primaryReport ? primaryReport.id : null,
          }),
        ],
        resolution_note: '',
        created_at: nowIso,
        updated_at: nowIso,
      };

      let dbResult = null;
      try {
        const rows = await restRequest('error_reports', { method: 'POST', body: reportData });
        dbResult = rows && rows.length ? rows[0] : reportData;
      } catch (dbErr) {
        console.error('POST /api/reports Supabase insert failed:', dbErr);
        const statusCode = !hasServiceRoleKey() ? 503 : 500;
        return res.status(statusCode).json({
          ok: false,
          success: false,
          error: 'Could not save error report to database. Please try again.',
        });
      }

      // If grouped onto an existing open primary report, bump its count & escalate severity
      let effectiveSeverity = initialSeverity;
      let effectiveCount = 1;
      if (primaryReport) {
        effectiveCount = Number(primaryReport.report_count || 1) + 1;
        effectiveSeverity = maxSeverity(primaryReport.severity, computeAutoSeverity(normalizedType, effectiveCount));
        const primaryAudit = Array.isArray(primaryReport.audit_log) ? primaryReport.audit_log.slice() : [];
        primaryAudit.push(makeAuditEntry(actor, 'duplicate_reported', {
          childReportId: dbResult.id,
          reportCount: effectiveCount,
          severity: effectiveSeverity,
        }));
        try {
          await restRequest('error_reports', {
            method: 'PATCH',
            query: `?id=eq.${encodeURIComponent(primaryReport.id)}`,
            body: {
              report_count: effectiveCount,
              severity: effectiveSeverity,
              updated_at: nowIso,
              audit_log: primaryAudit,
            },
          });
        } catch (bumpErr) {
          console.error('Failed to bump primary report count:', bumpErr);
        }
      }

      // Permanent Backend System Notification Log for Developers
      try {
        const sysNotif = {
          id: 'notif_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
          type: 'error_report',
          title: `🚨 DEV ALERT [${effectiveSeverity.toUpperCase()}]: ${normalizedType} in ${section}`,
          message: `${description}${questionRef ? ' (Ref: ' + questionRef + ')' : ''}${effectiveCount > 1 ? ' [x' + effectiveCount + ']' : ''}`,
          meta: { ...dbResult, reportId: dbResult.id, primaryReportId: primaryReport ? primaryReport.id : dbResult.id },
          dev_status: 'UNREAD',
          priority: effectiveSeverity === 'critical' ? 'CRITICAL' : effectiveSeverity === 'high' ? 'HIGH' : 'MEDIUM',
          created_at: nowIso,
        };
        await restRequest('system_notifications', { method: 'POST', body: sysNotif });
      } catch (sysErr) {
        console.error('Failed to insert system_notifications row:', sysErr);
      }

      // Developer Webhook Notification (Owner-only custom URL or server env URL)
      const targetWebhook = (caller && caller.role === 'owner' && devWebhookUrl) || process.env.DEV_DISCORD_WEBHOOK_URL || process.env.DEV_WEBHOOK_URL;
      if (targetWebhook && String(targetWebhook).startsWith('http')) {
        const discordEmbed = {
          embeds: [{
            title: `🚨 DEV ALERT [${effectiveSeverity.toUpperCase()}]: New Student App Error Report`,
            color: effectiveSeverity === 'critical' ? 10038562 : 15158332,
            fields: [
              { name: '🆔 Report ID', value: String(dbResult.id), inline: true },
              { name: '🔥 Severity / Count', value: `${effectiveSeverity.toUpperCase()} (x${effectiveCount})`, inline: true },
              { name: '👤 Student', value: `${studentName} (${studentId})`, inline: true },
              { name: '🏢 Consultancy', value: String(consultancyId || 'default_consultancy'), inline: true },
              { name: '📌 Section / Context', value: `${section} · ${label}`, inline: false },
              { name: '🏷 Error Type', value: normalizedType, inline: true },
              { name: '📍 Question Ref', value: questionRef || 'N/A', inline: true },
              { name: '💬 Issue Description', value: description, inline: false },
            ],
            footer: { text: 'ViaTestPrep Developer Push Alert Engine' },
            timestamp: nowIso,
          }],
        };
        await sendWebhookWithRetry(targetWebhook, discordEmbed);
      }

      return res.status(200).json({
        ok: true,
        success: true,
        report: dbResult,
        primaryReportId: primaryReport ? primaryReport.id : dbResult.id,
      });
    }

    // 2. GET: Admin/Teacher/Dev Fetches Reports
    if (req.method === 'GET') {
      const caller = getCaller(req);
      if (!caller) return res.status(401).json({ ok: false, error: 'Please log in to view reports.' });
      if (caller.role !== 'owner' && caller.role !== 'consultancy') {
        return res.status(403).json({ ok: false, error: 'Not allowed.' });
      }

      const rawCid = req.query.consultancyId;
      const isAllOwner = caller.role === 'owner' && (!rawCid || rawCid === 'all' || rawCid === '__owner__');
      const consultancyId = isAllOwner ? 'all' : (caller.role === 'owner' ? rawCid : caller.id);

      let query = '?order=created_at.desc';
      if (consultancyId !== 'all') {
        query = `?consultancy_id=eq.${encodeURIComponent(consultancyId)}&order=created_at.desc`;
      }

      if (isPreviewWithoutDb()) {
        return res.status(200).json({ ok: true, success: true, reports: [], previewMode: true });
      }

      try {
        const reports = await restRequest('error_reports', { method: 'GET', query });
        return res.status(200).json({ ok: true, success: true, reports: reports || [] });
      } catch (dbErr) {
        console.error('GET /api/reports Supabase query failed:', dbErr);
        const statusCode = !hasServiceRoleKey() ? 503 : 500;
        return res.status(statusCode).json({
          ok: false,
          success: false,
          error: 'Could not load error reports from database.',
        });
      }
    }

    // 3. PATCH: Admin/Dev Updates or Resolves Report
    if (req.method === 'PATCH') {
      const { reportId, status, workflowStatus, resolutionNote, assignedTo } = req.body || {};
      if (!reportId) return res.status(400).json({ ok: false, error: 'reportId is required.' });
      const caller = getCaller(req);
      if (!caller) return res.status(401).json({ ok: false, error: 'Please log in to update reports.' });

      if (isPreviewWithoutDb()) {
        if (caller.role !== 'owner' && caller.role !== 'consultancy') {
          return res.status(403).json({ ok: false, error: 'Not allowed.' });
        }
        return res.status(200).json({ ok: true, success: true, previewMode: true, report: null });
      }

      let existingReport = null;
      try {
        const found = await restRequest('error_reports', {
          method: 'GET',
          query: `?id=eq.${encodeURIComponent(reportId)}&limit=1`,
        });
        existingReport = found && found[0] ? found[0] : null;
      } catch (e) {
        console.error('PATCH /api/reports lookup failed:', e);
        const statusCode = !hasServiceRoleKey() ? 503 : 500;
        return res.status(statusCode).json({ ok: false, error: 'Could not look up report in database.' });
      }

      if (caller.role !== 'owner') {
        if (caller.role !== 'consultancy') return res.status(403).json({ ok: false, error: 'Not allowed.' });
        const owned = !!(existingReport && String(existingReport.consultancy_id) === String(caller.id));
        if (!owned) return res.status(403).json({ ok: false, error: 'Not allowed.' });
      }

      const nextWorkflow = VALID_WORKFLOW_STATUSES.has(String(workflowStatus || status || '').toLowerCase())
        ? String(workflowStatus || status).toLowerCase()
        : 'resolved';
      const nextStatus = (nextWorkflow === 'resolved' || nextWorkflow === 'dismissed') ? nextWorkflow : (status || nextWorkflow);
      const isClosed = nextWorkflow === 'resolved' || nextWorkflow === 'dismissed';
      const actor = caller.role === 'owner' ? 'owner' : `consultancy:${caller.id}`;
      const nowIso = new Date().toISOString();

      const audit = existingReport && Array.isArray(existingReport.audit_log) ? existingReport.audit_log.slice() : [];
      audit.push(makeAuditEntry(actor, `status_${nextWorkflow}`, {
        resolutionNote: clip(resolutionNote, 500),
        assignedTo: assignedTo ? clip(assignedTo, 120) : undefined,
      }));

      const patchBody = {
        status: nextStatus,
        workflow_status: nextWorkflow,
        resolution_note: clip(resolutionNote, 1000),
        updated_at: nowIso,
        audit_log: audit,
      };
      if (assignedTo !== undefined) patchBody.assigned_to = clip(assignedTo, 120);
      if (isClosed) {
        patchBody.resolved_at = nowIso;
        patchBody.resolved_by = actor;
      } else {
        patchBody.resolved_at = null;
      }

      try {
        const rows = await restRequest('error_reports', {
          method: 'PATCH',
          query: `?id=eq.${encodeURIComponent(reportId)}`,
          body: patchBody,
        });
        const updated = rows && rows.length ? rows[0] : null;
        if (isClosed) {
          await syncNotificationForReport(reportId, 'READ');
        }
        return res.status(200).json({ ok: true, success: true, report: updated });
      } catch (dbErr) {
        console.error('PATCH /api/reports Supabase update failed:', dbErr);
        const statusCode = !hasServiceRoleKey() ? 503 : 500;
        return res.status(statusCode).json({
          ok: false,
          success: false,
          error: 'Could not update error report in database.',
        });
      }
    }

    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  } catch (err) {
    console.error('API /api/reports handler error:', err);
    return res.status(500).json({ ok: false, error: err.message || 'Internal Server Error' });
  }
};
