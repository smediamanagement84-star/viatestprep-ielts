// Staff management + staff login (RBAC) + deduplicated CSV import endpoints.
const crypto = require('crypto');
const { restRequest } = require('../_lib/supabaseAdmin');
const { signSession } = require('../_lib/sessionToken');
const { PLAN_CAPACITY } = require('../_lib/plans');
const {
  STAFF_ROLES,
  requireConsultancyCaller,
  normalizePhone10,
  hashPassword,
  verifyPassword,
  clip,
  sendError,
  dbReady,
} = require('./rbac');

async function staffHandler(req, res) {
  if (!dbReady()) return res.status(503).json({ ok: false, error: 'Database not configured.' });
  const auth = requireConsultancyCaller(req, res, 'staff:manage');
  if (!auth) return;

  if (req.method === 'GET') {
    try {
      const q = !auth.isOwner
        ? `?consultancy_id=eq.${encodeURIComponent(auth.consultancyId)}&select=id,consultancy_id,name,email,role,is_active,created_at&order=created_at.asc`
        : (auth.consultancyId ? `?consultancy_id=eq.${encodeURIComponent(auth.consultancyId)}&select=id,consultancy_id,name,email,role,is_active,created_at&order=created_at.asc` : '?select=id,consultancy_id,name,email,role,is_active,created_at&order=created_at.asc');
      const members = await restRequest('consultancy_members', { method: 'GET', query: q });
      return res.status(200).json({ ok: true, members: members || [] });
    } catch (err) {
      return sendError(res, err, 'Could not load staff members.');
    }
  }

  if (req.method === 'POST') {
    const body = req.body || {};
    const name = clip(body.name, 120);
    const email = clip(body.email, 160).toLowerCase();
    const role = STAFF_ROLES.includes(body.role) ? body.role : 'counsellor';
    const password = String(body.password || '');
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ ok: false, error: 'Valid staff name and email are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ ok: false, error: 'Staff password must be at least 6 characters.' });
    }
    if (!auth.consultancyId) return res.status(400).json({ ok: false, error: 'consultancyId is required.' });
    try {
      const existing = await restRequest('consultancy_members', {
        method: 'GET',
        query: `?email=eq.${encodeURIComponent(email)}&select=id&limit=1`,
      });
      if (existing && existing[0]) {
        return res.status(409).json({ ok: false, error: 'A staff account with that email already exists.' });
      }
      const rows = await restRequest('consultancy_members', {
        method: 'POST',
        body: {
          consultancy_id: auth.consultancyId,
          name,
          email,
          role,
          password_hash: hashPassword(password),
          is_active: true,
        },
      });
      const created = rows && rows[0] ? { ...rows[0] } : null;
      if (created) delete created.password_hash;
      return res.status(200).json({ ok: true, member: created });
    } catch (err) {
      return sendError(res, err, 'Could not create staff member.');
    }
  }

  if (req.method === 'PATCH') {
    const body = req.body || {};
    const memberId = clip(body.memberId, 80);
    if (!memberId) return res.status(400).json({ ok: false, error: 'memberId is required.' });
    try {
      const existingRows = await restRequest('consultancy_members', {
        method: 'GET',
        query: `?id=eq.${encodeURIComponent(memberId)}&limit=1`,
      });
      const existing = existingRows && existingRows[0];
      if (!existing) return res.status(404).json({ ok: false, error: 'Staff member not found.' });
      if (!auth.isOwner && String(existing.consultancy_id) !== String(auth.consultancyId)) {
        return res.status(403).json({ ok: false, error: 'Access denied for this staff account.' });
      }
      const patch = {};
      if (body.role && STAFF_ROLES.includes(body.role)) patch.role = body.role;
      if (typeof body.is_active === 'boolean') patch.is_active = body.is_active;
      if (body.name) patch.name = clip(body.name, 120);
      if (body.password && String(body.password).length >= 6) {
        patch.password_hash = hashPassword(body.password);
      }
      const rows = await restRequest('consultancy_members', {
        method: 'PATCH',
        query: `?id=eq.${encodeURIComponent(memberId)}`,
        body: patch,
      });
      const updated = rows && rows[0] ? { ...rows[0] } : null;
      if (updated) delete updated.password_hash;
      return res.status(200).json({ ok: true, member: updated });
    } catch (err) {
      return sendError(res, err, 'Could not update staff member.');
    }
  }

  if (req.method === 'DELETE') {
    const memberId = clip((req.body && req.body.memberId) || (req.query && req.query.memberId), 80);
    if (!memberId) return res.status(400).json({ ok: false, error: 'memberId is required.' });
    try {
      const existingRows = await restRequest('consultancy_members', {
        method: 'GET',
        query: `?id=eq.${encodeURIComponent(memberId)}&limit=1`,
      });
      const existing = existingRows && existingRows[0];
      if (!existing) return res.status(404).json({ ok: false, error: 'Staff member not found.' });
      if (!auth.isOwner && String(existing.consultancy_id) !== String(auth.consultancyId)) {
        return res.status(403).json({ ok: false, error: 'Access denied for this staff account.' });
      }
      await restRequest('consultancy_members', {
        method: 'DELETE',
        query: `?id=eq.${encodeURIComponent(memberId)}`,
      });
      return res.status(200).json({ ok: true });
    } catch (err) {
      return sendError(res, err, 'Could not delete staff member.');
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}

async function staffLoginHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const body = req.body || {};
  const email = clip(body.email, 160).toLowerCase();
  const password = String(body.password || '');
  if (!email || !password) {
    return res.status(400).json({ ok: false, error: 'Email and password are required.' });
  }
  if (!dbReady()) return res.status(503).json({ ok: false, error: 'Database not configured.' });

  try {
    const members = await restRequest('consultancy_members', {
      method: 'GET',
      query: `?email=eq.${encodeURIComponent(email)}&limit=1`,
    });
    const member = members && members[0];
    if (!member || !verifyPassword(password, member.password_hash)) {
      return res.status(401).json({ ok: false, error: 'Invalid staff email or password.' });
    }
    if (member.is_active === false) {
      return res.status(403).json({ ok: false, error: 'Your staff account has been deactivated. Contact your consultancy admin.' });
    }

    const consRows = await restRequest('consultancies', {
      method: 'GET',
      query: `?id=eq.${encodeURIComponent(member.consultancy_id)}&limit=1`,
    });
    const cons = consRows && consRows[0];
    if (!cons) return res.status(404).json({ ok: false, error: 'Parent consultancy not found.' });

    const token = signSession('consultancy', cons.id, undefined, {
      staffRole: member.role,
      staffId: member.id,
      staffName: member.name,
    });
    if (!token) return res.status(500).json({ ok: false, error: 'Could not issue session token.' });

    return res.status(200).json({
      ok: true,
      id: cons.id,
      name: cons.name,
      planName: cons.plan_name,
      expiresAt: cons.expires_at,
      staffId: member.id,
      staffName: member.name,
      staffRole: member.role,
      sessionToken: token,
    });
  } catch (err) {
    return sendError(res, err, 'Could not sign in.');
  }
}

async function csvImportHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  if (!dbReady()) return res.status(503).json({ ok: false, error: 'Database not configured.' });

  const auth = requireConsultancyCaller(req, res, 'csv:import');
  if (!auth) return;
  const rowsInput = Array.isArray(req.body && req.body.rows) ? req.body.rows : [];
  if (rowsInput.length === 0) return res.status(400).json({ ok: false, error: 'No CSV rows supplied.' });
  if (!auth.consultancyId) return res.status(400).json({ ok: false, error: 'consultancyId is required.' });

  try {
    const [consRows, existingRows] = await Promise.all([
      restRequest('consultancies', { method: 'GET', query: `?id=eq.${encodeURIComponent(auth.consultancyId)}&limit=1` }),
      restRequest('students', { method: 'GET', query: `?consultancy_id=eq.${encodeURIComponent(auth.consultancyId)}&select=id,email,phone` }),
    ]);
    const cons = consRows && consRows[0];
    const planKey = cons && cons.plan_name ? String(cons.plan_name).replace(' Plan', '') : 'Growth';
    const capacity = auth.isOwner || planKey === 'Developer Bypass' ? 99999 : (PLAN_CAPACITY[planKey] || 25);

    const existingList = existingRows || [];
    const seenEmails = new Set(existingList.map(s => String(s.email || '').toLowerCase()).filter(Boolean));
    const seenPhones = new Set(existingList.map(s => normalizePhone10(s.phone)).filter(Boolean));

    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const validStages = ['Inquiry', 'Enrolled', 'Mock Testing', 'Exam Ready', 'Completed'];
    let currentCount = existingList.length;
    let skippedDuplicate = 0;
    let skippedInvalid = 0;
    let skippedCapacity = 0;
    const toInsert = [];

    rowsInput.slice(0, 500).forEach((raw, idx) => {
      const name = clip(raw && raw.name, 120);
      const email = clip(raw && raw.email, 160).toLowerCase();
      const phone = clip(raw && raw.phone, 30);
      const p10 = normalizePhone10(phone);

      if (!name || !emailRe.test(email)) { skippedInvalid++; return; }
      if (seenEmails.has(email) || (p10 && seenPhones.has(p10))) { skippedDuplicate++; return; }
      if (currentCount >= capacity) { skippedCapacity++; return; }

      seenEmails.add(email);
      if (p10) seenPhones.add(p10);
      currentCount++;

      const targetBand = Math.min(9.0, Math.max(4.0, parseFloat(raw.targetBand || raw.target) || 7.0));
      const stage = validStages.includes(raw.stage) ? raw.stage : 'Enrolled';
      const status = raw.status === 'Paused' ? 'Paused' : 'Active';
      const followUp = raw.followUp && /^\d{4}-\d{2}-\d{2}$/.test(raw.followUp) ? raw.followUp : null;

      toInsert.push({
        consultancy_id: auth.consultancyId,
        name,
        email,
        phone,
        student_id: 'VTP-' + String(Math.floor(1000 + Math.random() * 9000)),
        target_band: targetBand,
        status,
        stage,
        next_follow_up: followUp,
        inquiry_source: clip(raw.source, 40) || 'CSV Import',
        notes: clip(raw.notes, 800),
        access_token: crypto.randomUUID(),
        access_level: 'full',
        access_expires_at: new Date(Date.now() + 30 * 86400000).toISOString(),
        activity_log: [{ date: new Date().toISOString(), type: 'note', text: 'Imported via CSV' }],
      });
    });

    let inserted = [];
    if (toInsert.length > 0) {
      inserted = await restRequest('students', { method: 'POST', body: toInsert });
    }
    return res.status(200).json({
      ok: true,
      added: (inserted || toInsert).length,
      skippedDuplicate,
      skippedInvalid,
      skippedCapacity,
      students: inserted || toInsert,
    });
  } catch (err) {
    return sendError(res, err, 'Could not import CSV rows.');
  }
}

module.exports = { staffHandler, staffLoginHandler, csvImportHandler };
