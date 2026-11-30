// Public inquiry capture (QR / shareable URL per consultancy) + source analytics.
// Spam-protected with honeypot field, minimum interaction timing, input
// validation, and per-IP + consultancy sliding-window rate limiting.
const crypto = require('crypto');
const { restRequest } = require('../_lib/supabaseAdmin');
const { clip, normalizePhone10, sendError, dbReady } = require('./rbac');

const ALLOWED_SOURCES = ['Facebook', 'Walk-in', 'Referral', 'Website', 'Instagram', 'Other'];
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_HITS = 5;
const rateBuckets = new Map();

function getClientIp(req) {
  const xff = req.headers && (req.headers['x-forwarded-for'] || req.headers['x-real-ip']);
  if (xff) return String(xff).split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function checkRateLimit(ip, consultancyId) {
  const key = `${ip}::${consultancyId}`;
  const now = Date.now();
  const list = (rateBuckets.get(key) || []).filter(ts => now - ts < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX_HITS) {
    rateBuckets.set(key, list);
    return false;
  }
  list.push(now);
  rateBuckets.set(key, list);
  return true;
}

function _resetRateLimit() {
  rateBuckets.clear();
}

async function inquiryInfo(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const consultancyId = clip(req.query && req.query.consultancyId, 80);
  if (!consultancyId) return res.status(400).json({ ok: false, error: 'consultancyId is required' });
  if (!dbReady()) return res.status(200).json({ ok: true, consultancy: { id: consultancyId, name: 'ViaTestPrep Consultancy' } });
  try {
    const rows = await restRequest('consultancies', {
      method: 'GET',
      query: `?id=eq.${encodeURIComponent(consultancyId)}&select=id,name&limit=1`,
    });
    if (!rows || !rows[0]) return res.status(404).json({ ok: false, error: 'Consultancy not found' });
    return res.status(200).json({ ok: true, consultancy: { id: rows[0].id, name: rows[0].name } });
  } catch (err) {
    return sendError(res, err, 'Could not load consultancy details');
  }
}

async function inquirySubmit(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const body = req.body || {};

  // 1. Honeypot trap
  if (clip(body.website || body.company_url || body.hp, 200)) {
    return res.status(400).json({ ok: false, error: 'Invalid inquiry submission.' });
  }

  // 2. Minimum form fill duration check (>= 1.2s if timestamp provided)
  if (body.formRenderedAt) {
    const renderedMs = Number(body.formRenderedAt);
    if (!isNaN(renderedMs) && renderedMs > 0 && (Date.now() - renderedMs) < 1200) {
      return res.status(429).json({ ok: false, error: 'Please wait a moment before submitting.' });
    }
  }

  const consultancyId = clip(body.consultancyId, 80);
  const name = clip(body.name, 120);
  const phone = clip(body.phone, 30);
  const rawEmail = clip(body.email, 160).toLowerCase();
  const rawSource = clip(body.source, 40);
  const source = ALLOWED_SOURCES.includes(rawSource) ? rawSource : 'Website';
  const targetBand = Math.min(9.0, Math.max(4.0, parseFloat(body.targetBand) || 7.0));
  const notes = clip(body.notes, 800);

  if (!consultancyId) return res.status(400).json({ ok: false, error: 'Missing consultancy ID.' });
  if (name.length < 2) return res.status(400).json({ ok: false, error: 'Please enter your full name.' });
  const normPhone = normalizePhone10(phone);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail);
  if (!normPhone && !emailValid) {
    return res.status(400).json({ ok: false, error: 'Please provide a valid phone number or email address.' });
  }

  // 3. Sliding-window rate limit per IP + consultancy
  if (!checkRateLimit(getClientIp(req), consultancyId)) {
    return res.status(429).json({ ok: false, error: 'Too many submissions. Please try again in a few minutes.' });
  }

  if (!dbReady()) {
    return res.status(503).json({ ok: false, error: 'Database not configured on server.' });
  }

  try {
    const consultancies = await restRequest('consultancies', {
      method: 'GET',
      query: `?id=eq.${encodeURIComponent(consultancyId)}&select=id,name&limit=1`,
    });
    if (!consultancies || !consultancies[0]) {
      return res.status(404).json({ ok: false, error: 'Consultancy not found.' });
    }

    const email = emailValid ? rawEmail : `inquiry_${normPhone}_${Date.now()}@inquiry.viatestprep.local`;
    // Check duplicates in this consultancy
    const existing = await restRequest('students', {
      method: 'GET',
      query: `?consultancy_id=eq.${encodeURIComponent(consultancyId)}&select=id,name,email,phone,stage`,
    });
    const dup = (existing || []).find(s =>
      (emailValid && s.email && s.email.toLowerCase() === email) ||
      (normPhone && normalizePhone10(s.phone) === normPhone)
    );
    if (dup) {
      return res.status(200).json({
        ok: true,
        duplicate: true,
        consultancyName: consultancies[0].name,
        message: 'Thank you! We already have your contact on file and a counsellor will reach out shortly.',
      });
    }

    const accessToken = crypto.randomUUID();
    const displayId = 'VTP-' + String(Math.floor(1000 + Math.random() * 9000));
    const nowIso = new Date().toISOString();
    const activityLog = [{
      date: nowIso,
      type: 'inquiry',
      text: `Public inquiry via ${source}${notes ? ': ' + notes : ''}`,
    }];

    const payload = {
      consultancy_id: consultancyId,
      name,
      email,
      phone: phone || '',
      student_id: displayId,
      target_band: targetBand,
      status: 'Active',
      stage: 'Inquiry',
      inquiry_source: source,
      notes: notes || `Lead captured via ${source} inquiry form.`,
      access_token: accessToken,
      access_level: 'full',
      access_expires_at: new Date(Date.now() + 14 * 86400000).toISOString(),
      activity_log: activityLog,
    };

    const inserted = await restRequest('students', { method: 'POST', body: payload });
    const created = inserted && inserted[0] ? inserted[0] : payload;

    if (created.id) {
      await restRequest('student_notes', {
        method: 'POST',
        body: {
          consultancy_id: consultancyId,
          student_id: created.id,
          author_name: name,
          author_role: 'public_inquiry',
          note_type: 'inquiry',
          note_text: `Inquiry received via ${source}${notes ? ' — ' + notes : ''}`,
        },
      }).catch(() => {});
    }

    return res.status(200).json({
      ok: true,
      consultancyName: consultancies[0].name,
      student: { id: created.id, name: created.name, stage: 'Inquiry', source },
      message: 'Inquiry submitted! A counsellor will contact you soon.',
    });
  } catch (err) {
    return sendError(res, err, 'Could not submit inquiry right now.');
  }
}

module.exports = { inquiryInfo, inquirySubmit, ALLOWED_SOURCES, _resetRateLimit };
