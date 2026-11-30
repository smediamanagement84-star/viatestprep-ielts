// Notes & activity log + Fee installments endpoints for /api/crm/[action].js.
const { restRequest } = require('../_lib/supabaseAdmin');
const { requireConsultancyCaller, verifyStudentOwnership, clip, sendError, dbReady } = require('./rbac');

async function recalcStudentTuitionTotals(studentId) {
  try {
    const rows = await restRequest('fee_installments', {
      method: 'GET',
      query: `?student_id=eq.${encodeURIComponent(studentId)}`,
    });
    if (!Array.isArray(rows) || rows.length === 0) return;
    let total = 0;
    let paid = 0;
    let latestMethod = null;
    let latestDate = null;
    rows.forEach(r => {
      const amt = Number(r.amount) || 0;
      total += amt;
      if (r.status === 'paid') {
        paid += amt;
        if (r.payment_method) latestMethod = r.payment_method;
        if (r.paid_at) latestDate = String(r.paid_at).split('T')[0];
      }
    });
    const status = paid >= total && total > 0 ? 'Paid' : (paid > 0 ? 'Partially Paid' : 'Pending');
    await restRequest('students', {
      method: 'PATCH',
      query: `?id=eq.${encodeURIComponent(studentId)}`,
      body: {
        tuition_fee: total,
        tuition_paid_amount: paid,
        tuition_status: status,
        ...(latestMethod ? { tuition_method: latestMethod } : {}),
        ...(latestDate ? { tuition_date: latestDate } : {}),
      },
    }).catch(() => {});
  } catch (e) {}
}

async function notesHandler(req, res) {
  if (!dbReady()) return res.status(503).json({ ok: false, error: 'Database not configured.' });

  if (req.method === 'GET') {
    const auth = requireConsultancyCaller(req, res, 'notes:read');
    if (!auth) return;
    const studentId = clip(req.query && req.query.studentId, 80);
    if (!studentId) return res.status(400).json({ ok: false, error: 'studentId is required.' });
    try {
      const student = await verifyStudentOwnership(studentId, auth.consultancyId, auth.isOwner);
      if (student === 'forbidden') return res.status(403).json({ ok: false, error: 'Access denied for this student.' });
      if (!student) return res.status(404).json({ ok: false, error: 'Student not found.' });

      const notes = await restRequest('student_notes', {
        method: 'GET',
        query: `?student_id=eq.${encodeURIComponent(studentId)}&order=created_at.desc`,
      });
      return res.status(200).json({ ok: true, notes: notes || [] });
    } catch (err) {
      return sendError(res, err, 'Could not load student notes.');
    }
  }

  if (req.method === 'POST') {
    const auth = requireConsultancyCaller(req, res, 'notes:write');
    if (!auth) return;
    const body = req.body || {};
    const studentId = clip(body.studentId, 80);
    const noteText = clip(body.text || body.noteText, 2000);
    const noteType = ['note', 'stage', 'followup', 'payment', 'attendance', 'inquiry'].includes(body.type)
      ? body.type : 'note';
    if (!studentId || !noteText) {
      return res.status(400).json({ ok: false, error: 'studentId and text are required.' });
    }
    try {
      const student = await verifyStudentOwnership(studentId, auth.consultancyId, auth.isOwner);
      if (student === 'forbidden') return res.status(403).json({ ok: false, error: 'Access denied for this student.' });
      if (!student) return res.status(404).json({ ok: false, error: 'Student not found.' });

      const authorName = auth.caller.staffName || 'Consultancy Admin';
      const authorRole = auth.role || 'admin';
      const rows = await restRequest('student_notes', {
        method: 'POST',
        body: {
          consultancy_id: student.consultancy_id || auth.consultancyId,
          student_id: studentId,
          author_name: authorName,
          author_role: authorRole,
          note_type: noteType,
          note_text: noteText,
        },
      });
      const existingLog = Array.isArray(student.activity_log) ? student.activity_log : [];
      const updatedLog = [{
        date: new Date().toISOString(),
        type: noteType,
        author: authorName,
        role: authorRole,
        text: noteText,
      }, ...existingLog].slice(0, 50);
      await restRequest('students', {
        method: 'PATCH',
        query: `?id=eq.${encodeURIComponent(studentId)}`,
        body: { activity_log: updatedLog },
      }).catch(() => {});

      return res.status(200).json({ ok: true, note: (rows && rows[0]) || null });
    } catch (err) {
      return sendError(res, err, 'Could not save note.');
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}

async function installmentsHandler(req, res) {
  if (!dbReady()) return res.status(503).json({ ok: false, error: 'Database not configured.' });

  if (req.method === 'GET') {
    const auth = requireConsultancyCaller(req, res, 'installments:read');
    if (!auth) return;
    const studentId = clip(req.query && req.query.studentId, 80);
    try {
      const filters = [];
      if (!auth.isOwner) filters.push(`consultancy_id=eq.${encodeURIComponent(auth.consultancyId)}`);
      else if (auth.consultancyId) filters.push(`consultancy_id=eq.${encodeURIComponent(auth.consultancyId)}`);
      if (studentId) {
        const student = await verifyStudentOwnership(studentId, auth.consultancyId, auth.isOwner);
        if (student === 'forbidden') return res.status(403).json({ ok: false, error: 'Access denied for this student.' });
        filters.push(`student_id=eq.${encodeURIComponent(studentId)}`);
      }
      const query = (filters.length ? '?' + filters.join('&') + '&' : '?') + 'order=due_date.asc';
      const rows = await restRequest('fee_installments', { method: 'GET', query });
      const todayIso = new Date().toISOString().split('T')[0];
      const normalized = (rows || []).map(r => ({
        ...r,
        isOverdue: r.status !== 'paid' && r.due_date && r.due_date < todayIso,
      }));
      return res.status(200).json({ ok: true, installments: normalized });
    } catch (err) {
      return sendError(res, err, 'Could not load installments.');
    }
  }

  if (req.method === 'POST') {
    const auth = requireConsultancyCaller(req, res, 'installments:write');
    if (!auth) return;
    const body = req.body || {};
    const studentId = clip(body.studentId, 80);
    const title = clip(body.title, 120) || 'Tuition Installment';
    const amount = parseInt(body.amount, 10);
    const dueDate = clip(body.dueDate, 20);
    const status = body.status === 'paid' ? 'paid' : 'pending';
    const paymentMethod = clip(body.paymentMethod, 60) || null;
    const notes = clip(body.notes, 400) || null;

    if (!studentId || isNaN(amount) || amount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      return res.status(400).json({ ok: false, error: 'Valid studentId, positive amount, and YYYY-MM-DD dueDate are required.' });
    }
    try {
      const student = await verifyStudentOwnership(studentId, auth.consultancyId, auth.isOwner);
      if (student === 'forbidden') return res.status(403).json({ ok: false, error: 'Access denied for this student.' });
      if (!student) return res.status(404).json({ ok: false, error: 'Student not found.' });

      const rows = await restRequest('fee_installments', {
        method: 'POST',
        body: {
          consultancy_id: student.consultancy_id || auth.consultancyId,
          student_id: studentId,
          title,
          amount,
          due_date: dueDate,
          status,
          paid_at: status === 'paid' ? new Date().toISOString() : null,
          payment_method: paymentMethod,
          notes,
        },
      });
      await recalcStudentTuitionTotals(studentId);
      return res.status(200).json({ ok: true, installment: (rows && rows[0]) || null });
    } catch (err) {
      return sendError(res, err, 'Could not create fee installment.');
    }
  }

  if (req.method === 'PATCH') {
    const auth = requireConsultancyCaller(req, res, 'installments:write');
    if (!auth) return;
    const body = req.body || {};
    const installmentId = clip(body.installmentId, 80);
    if (!installmentId) return res.status(400).json({ ok: false, error: 'installmentId is required.' });
    try {
      const existingRows = await restRequest('fee_installments', {
        method: 'GET',
        query: `?id=eq.${encodeURIComponent(installmentId)}&limit=1`,
      });
      const existing = existingRows && existingRows[0];
      if (!existing) return res.status(404).json({ ok: false, error: 'Installment not found.' });
      if (!auth.isOwner && String(existing.consultancy_id) !== String(auth.consultancyId)) {
        return res.status(403).json({ ok: false, error: 'Access denied for this installment.' });
      }

      const patch = {};
      if (body.status && ['pending', 'paid', 'overdue'].includes(body.status)) {
        patch.status = body.status;
        patch.paid_at = body.status === 'paid' ? new Date().toISOString() : null;
      }
      if (body.paymentMethod !== undefined) patch.payment_method = clip(body.paymentMethod, 60);
      if (body.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)) patch.due_date = body.dueDate;
      if (body.amount !== undefined && parseInt(body.amount, 10) > 0) patch.amount = parseInt(body.amount, 10);
      if (body.title) patch.title = clip(body.title, 120);

      const rows = await restRequest('fee_installments', {
        method: 'PATCH',
        query: `?id=eq.${encodeURIComponent(installmentId)}`,
        body: patch,
      });
      await recalcStudentTuitionTotals(existing.student_id);
      return res.status(200).json({ ok: true, installment: (rows && rows[0]) || null });
    } catch (err) {
      return sendError(res, err, 'Could not update installment.');
    }
  }

  if (req.method === 'DELETE') {
    const auth = requireConsultancyCaller(req, res, 'installments:write');
    if (!auth) return;
    const installmentId = clip((req.body && req.body.installmentId) || (req.query && req.query.installmentId), 80);
    if (!installmentId) return res.status(400).json({ ok: false, error: 'installmentId is required.' });
    try {
      const existingRows = await restRequest('fee_installments', {
        method: 'GET',
        query: `?id=eq.${encodeURIComponent(installmentId)}&limit=1`,
      });
      const existing = existingRows && existingRows[0];
      if (!existing) return res.status(404).json({ ok: false, error: 'Installment not found.' });
      if (!auth.isOwner && String(existing.consultancy_id) !== String(auth.consultancyId)) {
        return res.status(403).json({ ok: false, error: 'Access denied for this installment.' });
      }
      await restRequest('fee_installments', {
        method: 'DELETE',
        query: `?id=eq.${encodeURIComponent(installmentId)}`,
      });
      await recalcStudentTuitionTotals(existing.student_id);
      return res.status(200).json({ ok: true });
    } catch (err) {
      return sendError(res, err, 'Could not delete installment.');
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}

module.exports = { notesHandler, installmentsHandler };
