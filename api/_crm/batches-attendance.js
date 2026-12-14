// Batches & daily attendance endpoints for /api/crm/[action].js.
const { restRequest } = require('../_lib/supabaseAdmin');
const { requireConsultancyCaller, verifyStudentOwnership, clip, sendError, dbReady } = require('./rbac');

async function verifyBatchOwnership(batchId, consultancyId, isOwner) {
  if (!batchId) return null;
  const rows = await restRequest('batches', {
    method: 'GET',
    query: `?id=eq.${encodeURIComponent(batchId)}&limit=1`,
  });
  const batch = rows && rows[0];
  if (!batch) return null;
  if (!isOwner && String(batch.consultancy_id) !== String(consultancyId)) return 'forbidden';
  return batch;
}

async function batchesHandler(req, res) {
  if (!dbReady()) return res.status(503).json({ ok: false, error: 'Database not configured.' });

  if (req.method === 'GET') {
    const auth = requireConsultancyCaller(req, res, 'batches:read');
    if (!auth) return;
    try {
      const q = !auth.isOwner
        ? `?consultancy_id=eq.${encodeURIComponent(auth.consultancyId)}&order=created_at.desc`
        : (auth.consultancyId ? `?consultancy_id=eq.${encodeURIComponent(auth.consultancyId)}&order=created_at.desc` : '?order=created_at.desc');
      const rows = await restRequest('batches', { method: 'GET', query: q });
      return res.status(200).json({ ok: true, batches: rows || [] });
    } catch (err) {
      return sendError(res, err, 'Could not load batches.');
    }
  }

  if (req.method === 'POST') {
    const auth = requireConsultancyCaller(req, res, 'batches:write');
    if (!auth) return;
    const body = req.body || {};
    const name = clip(body.name, 120);
    const schedule = clip(body.schedule, 120);
    const instructor = clip(body.instructor, 100);
    const capacity = Math.min(200, Math.max(1, parseInt(body.capacity, 10) || 25));
    if (!name) return res.status(400).json({ ok: false, error: 'Batch name is required.' });
    if (!auth.consultancyId) return res.status(400).json({ ok: false, error: 'consultancyId is required.' });
    try {
      const rows = await restRequest('batches', {
        method: 'POST',
        body: {
          consultancy_id: auth.consultancyId,
          name,
          schedule: schedule || 'Sun–Fri',
          instructor: instructor || (auth.caller.staffName || 'Instructor'),
          capacity,
          status: 'active',
        },
      });
      return res.status(200).json({ ok: true, batch: (rows && rows[0]) || null });
    } catch (err) {
      return sendError(res, err, 'Could not create batch.');
    }
  }

  if (req.method === 'PATCH') {
    const auth = requireConsultancyCaller(req, res, 'batches:write');
    if (!auth) return;
    const body = req.body || {};
    const batchId = clip(body.batchId, 80);
    if (!batchId) return res.status(400).json({ ok: false, error: 'batchId is required.' });
    try {
      const batch = await verifyBatchOwnership(batchId, auth.consultancyId, auth.isOwner);
      if (batch === 'forbidden') return res.status(403).json({ ok: false, error: 'Access denied for this batch.' });
      if (!batch) return res.status(404).json({ ok: false, error: 'Batch not found.' });

      const patch = {};
      if (body.name) patch.name = clip(body.name, 120);
      if (body.schedule !== undefined) patch.schedule = clip(body.schedule, 120);
      if (body.instructor !== undefined) patch.instructor = clip(body.instructor, 100);
      if (body.status && ['active', 'completed', 'archived'].includes(body.status)) patch.status = body.status;

      let updated = batch;
      if (Object.keys(patch).length > 0) {
        const rows = await restRequest('batches', {
          method: 'PATCH',
          query: `?id=eq.${encodeURIComponent(batchId)}`,
          body: patch,
        });
        if (rows && rows[0]) updated = rows[0];
      }

      if (Array.isArray(body.assignStudentIds)) {
        for (const sid of body.assignStudentIds.slice(0, 100)) {
          const st = await verifyStudentOwnership(sid, auth.consultancyId, auth.isOwner);
          if (st === 'forbidden') return res.status(403).json({ ok: false, error: 'Cannot assign another consultancy’s student.' });
          if (st) {
            await restRequest('students', {
              method: 'PATCH',
              query: `?id=eq.${encodeURIComponent(sid)}`,
              body: { batch_id: batchId },
            });
          }
        }
      }
      if (Array.isArray(body.unassignStudentIds)) {
        for (const sid of body.unassignStudentIds.slice(0, 100)) {
          const st = await verifyStudentOwnership(sid, auth.consultancyId, auth.isOwner);
          if (st === 'forbidden') return res.status(403).json({ ok: false, error: 'Access denied.' });
          if (st) {
            await restRequest('students', {
              method: 'PATCH',
              query: `?id=eq.${encodeURIComponent(sid)}`,
              body: { batch_id: null },
            });
          }
        }
      }

      return res.status(200).json({ ok: true, batch: updated });
    } catch (err) {
      return sendError(res, err, 'Could not update batch.');
    }
  }

  if (req.method === 'DELETE') {
    const auth = requireConsultancyCaller(req, res, 'batches:write');
    if (!auth) return;
    const batchId = clip((req.query && req.query.batchId) || (req.body && req.body.batchId), 80);
    if (!batchId) return res.status(400).json({ ok: false, error: 'batchId is required.' });
    try {
      const batch = await verifyBatchOwnership(batchId, auth.consultancyId, auth.isOwner);
      if (batch === 'forbidden') return res.status(403).json({ ok: false, error: 'Access denied for this batch.' });
      if (!batch) return res.status(404).json({ ok: false, error: 'Batch not found.' });

      await restRequest('students', {
        method: 'PATCH',
        query: `?batch_id=eq.${encodeURIComponent(batchId)}`,
        body: { batch_id: null },
      });
      await restRequest('batches', {
        method: 'DELETE',
        query: `?id=eq.${encodeURIComponent(batchId)}`,
      });
      return res.status(200).json({ ok: true });
    } catch (err) {
      return sendError(res, err, 'Could not delete batch.');
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}

async function attendanceHandler(req, res) {
  if (!dbReady()) return res.status(503).json({ ok: false, error: 'Database not configured.' });

  if (req.method === 'GET') {
    const auth = requireConsultancyCaller(req, res, 'batches:read');
    if (!auth) return;
    const batchId = clip(req.query && req.query.batchId, 80);
    const sessionDate = clip(req.query && req.query.date, 20);
    if (!batchId) return res.status(400).json({ ok: false, error: 'batchId is required.' });
    try {
      const batch = await verifyBatchOwnership(batchId, auth.consultancyId, auth.isOwner);
      if (batch === 'forbidden') return res.status(403).json({ ok: false, error: 'Access denied for this batch.' });
      if (!batch) return res.status(404).json({ ok: false, error: 'Batch not found.' });

      let query = `?batch_id=eq.${encodeURIComponent(batchId)}`;
      if (/^\d{4}-\d{2}-\d{2}$/.test(sessionDate)) {
        query += `&session_date=eq.${encodeURIComponent(sessionDate)}`;
      }
      query += '&order=session_date.desc';
      const records = await restRequest('batch_attendance', { method: 'GET', query });
      return res.status(200).json({ ok: true, records: records || [] });
    } catch (err) {
      return sendError(res, err, 'Could not load attendance.');
    }
  }

  if (req.method === 'POST') {
    const auth = requireConsultancyCaller(req, res, 'batches:write');
    if (!auth) return;
    const body = req.body || {};
    const batchId = clip(body.batchId, 80);
    const sessionDate = clip(body.sessionDate, 20) || new Date().toISOString().split('T')[0];
    const records = Array.isArray(body.records) ? body.records : [];
    if (!batchId || !/^\d{4}-\d{2}-\d{2}$/.test(sessionDate) || records.length === 0) {
      return res.status(400).json({ ok: false, error: 'batchId, YYYY-MM-DD sessionDate, and records[] are required.' });
    }
    try {
      const batch = await verifyBatchOwnership(batchId, auth.consultancyId, auth.isOwner);
      if (batch === 'forbidden') return res.status(403).json({ ok: false, error: 'Access denied for this batch.' });
      if (!batch) return res.status(404).json({ ok: false, error: 'Batch not found.' });

      const validStatuses = ['present', 'absent', 'late'];
      const payload = [];
      for (const rec of records.slice(0, 100)) {
        const sid = clip(rec && rec.studentId, 80);
        const st = await verifyStudentOwnership(sid, auth.consultancyId, auth.isOwner);
        if (st === 'forbidden') return res.status(403).json({ ok: false, error: 'Access denied for one or more students.' });
        if (!st) continue;
        const status = validStatuses.includes(rec.status) ? rec.status : 'present';
        payload.push({
          consultancy_id: batch.consultancy_id,
          batch_id: batchId,
          student_id: sid,
          session_date: sessionDate,
          status,
          marked_by: auth.caller.staffName || 'Consultancy Admin',
        });
      }
      if (payload.length === 0) return res.status(400).json({ ok: false, error: 'No valid student attendance records.' });

      const saved = await restRequest('batch_attendance', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        query: '?on_conflict=batch_id,student_id,session_date',
        body: payload,
      });
      return res.status(200).json({ ok: true, records: saved || [] });
    } catch (err) {
      return sendError(res, err, 'Could not save attendance.');
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}

module.exports = { batchesHandler, attendanceHandler };
