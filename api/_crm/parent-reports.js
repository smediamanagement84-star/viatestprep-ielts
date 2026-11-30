// Shareable, revocable, expiring read-only parent progress report links.
const crypto = require('crypto');
const { restRequest } = require('../_lib/supabaseAdmin');
const { requireConsultancyCaller, verifyStudentOwnership, clip, sendError, dbReady } = require('./rbac');

async function parentLinkHandler(req, res) {
  if (!dbReady()) return res.status(503).json({ ok: false, error: 'Database not configured.' });

  if (req.method === 'GET') {
    const auth = requireConsultancyCaller(req, res, 'parent_links:manage');
    if (!auth) return;
    const studentId = clip(req.query && req.query.studentId, 80);
    if (!studentId) return res.status(400).json({ ok: false, error: 'studentId is required.' });
    try {
      const student = await verifyStudentOwnership(studentId, auth.consultancyId, auth.isOwner);
      if (student === 'forbidden') return res.status(403).json({ ok: false, error: 'Access denied for this student.' });
      if (!student) return res.status(404).json({ ok: false, error: 'Student not found.' });

      const links = await restRequest('parent_report_links', {
        method: 'GET',
        query: `?student_id=eq.${encodeURIComponent(studentId)}&order=created_at.desc`,
      });
      return res.status(200).json({ ok: true, links: links || [] });
    } catch (err) {
      return sendError(res, err, 'Could not load parent links.');
    }
  }

  if (req.method === 'POST') {
    const auth = requireConsultancyCaller(req, res, 'parent_links:manage');
    if (!auth) return;
    const body = req.body || {};
    const studentId = clip(body.studentId, 80);
    const expiresDays = Math.min(90, Math.max(1, parseInt(body.expiresDays, 10) || 14));
    if (!studentId) return res.status(400).json({ ok: false, error: 'studentId is required.' });
    try {
      const student = await verifyStudentOwnership(studentId, auth.consultancyId, auth.isOwner);
      if (student === 'forbidden') return res.status(403).json({ ok: false, error: 'Access denied for this student.' });
      if (!student) return res.status(404).json({ ok: false, error: 'Student not found.' });

      const token = crypto.randomBytes(24).toString('base64url');
      const expiresAt = new Date(Date.now() + expiresDays * 86400000).toISOString();
      const rows = await restRequest('parent_report_links', {
        method: 'POST',
        body: {
          consultancy_id: student.consultancy_id || auth.consultancyId,
          student_id: studentId,
          token,
          expires_at: expiresAt,
          created_by: auth.caller.staffName || 'Consultancy Admin',
        },
      });
      return res.status(200).json({ ok: true, link: (rows && rows[0]) || { token, expires_at: expiresAt, student_id: studentId } });
    } catch (err) {
      return sendError(res, err, 'Could not create parent link.');
    }
  }

  if (req.method === 'DELETE' || req.method === 'PATCH') {
    const auth = requireConsultancyCaller(req, res, 'parent_links:manage');
    if (!auth) return;
    const linkId = clip((req.body && req.body.linkId) || (req.query && req.query.linkId), 80);
    if (!linkId) return res.status(400).json({ ok: false, error: 'linkId is required.' });
    try {
      const existingRows = await restRequest('parent_report_links', {
        method: 'GET',
        query: `?id=eq.${encodeURIComponent(linkId)}&limit=1`,
      });
      const existing = existingRows && existingRows[0];
      if (!existing) return res.status(404).json({ ok: false, error: 'Parent link not found.' });
      if (!auth.isOwner && String(existing.consultancy_id) !== String(auth.consultancyId)) {
        return res.status(403).json({ ok: false, error: 'Access denied for this link.' });
      }
      const rows = await restRequest('parent_report_links', {
        method: 'PATCH',
        query: `?id=eq.${encodeURIComponent(linkId)}`,
        body: { revoked_at: new Date().toISOString() },
      });
      return res.status(200).json({ ok: true, link: (rows && rows[0]) || null });
    } catch (err) {
      return sendError(res, err, 'Could not revoke parent link.');
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}

async function parentReportViewHandler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const token = clip(req.query && req.query.token, 120);
  if (!token || token.length < 20) {
    return res.status(404).json({ ok: false, error: 'Invalid progress report link.' });
  }
  if (!dbReady()) return res.status(503).json({ ok: false, error: 'Database not configured.' });

  try {
    const links = await restRequest('parent_report_links', {
      method: 'GET',
      query: `?token=eq.${encodeURIComponent(token)}&limit=1`,
    });
    const link = links && links[0];
    if (!link) return res.status(404).json({ ok: false, error: 'Progress report link not found.' });
    if (link.revoked_at) return res.status(410).json({ ok: false, error: 'This parent progress link has been revoked by the consultancy.' });
    if (new Date(link.expires_at).getTime() <= Date.now()) {
      return res.status(410).json({ ok: false, error: 'This parent progress link has expired.' });
    }

    const [studRows, consRows, mockRows, speakRows, attRows] = await Promise.all([
      restRequest('students', { method: 'GET', query: `?id=eq.${encodeURIComponent(link.student_id)}&limit=1` }),
      link.consultancy_id
        ? restRequest('consultancies', { method: 'GET', query: `?id=eq.${encodeURIComponent(link.consultancy_id)}&select=id,name&limit=1` })
        : Promise.resolve([]),
      restRequest('mock_history', { method: 'GET', query: `?student_id=eq.${encodeURIComponent(link.student_id)}&order=completed_at.desc` }).catch(() => []),
      restRequest('speaking_grades', { method: 'GET', query: `?student_id=eq.${encodeURIComponent(link.student_id)}&order=created_at.desc` }).catch(() => []),
      restRequest('batch_attendance', { method: 'GET', query: `?student_id=eq.${encodeURIComponent(link.student_id)}&order=session_date.desc` }).catch(() => []),
    ]);

    const stud = studRows && studRows[0];
    if (!stud) return res.status(404).json({ ok: false, error: 'Student profile not found.' });

    const scores = [];
    (mockRows || []).forEach(m => {
      const band = m.module_type === 'writing'
        ? m.writing_band
        : (m.module_type === 'listening' ? m.listening_band : m.reading_band);
      scores.push({
        test: m.test_name,
        module: m.module_type,
        date: m.completed_at ? String(m.completed_at).split('T')[0] : '',
        band: band != null ? Number(band) : null,
      });
    });
    (speakRows || []).forEach(sg => {
      scores.push({
        test: `Speaking: ${sg.cue_card_title}`,
        module: 'speaking',
        date: sg.created_at ? String(sg.created_at).split('T')[0] : '',
        band: sg.overall_band != null ? Number(sg.overall_band) : null,
      });
    });
    scores.sort((a, b) => String(a.date).localeCompare(String(b.date)));

    const attList = attRows || [];
    const attendance = {
      total: attList.length,
      present: attList.filter(a => a.status === 'present').length,
      late: attList.filter(a => a.status === 'late').length,
      absent: attList.filter(a => a.status === 'absent').length,
    };

    return res.status(200).json({
      ok: true,
      report: {
        consultancyName: (consRows && consRows[0] && consRows[0].name) || 'ViaTestPrep Consultancy',
        studentName: stud.name,
        studentId: stud.student_id || stud.id,
        targetBand: stud.target_band || 7.0,
        stage: stud.stage || 'Enrolled',
        status: stud.status || 'Active',
        scores,
        attendance,
        expiresAt: link.expires_at,
      },
    });
  } catch (err) {
    return sendError(res, err, 'Could not load parent progress report.');
  }
}

module.exports = { parentLinkHandler, parentReportViewHandler };
