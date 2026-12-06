const { restRequest, hasServiceRoleKey } = require('./_lib/supabaseAdmin');
const { isOwner } = require('./_lib/ownerAuth');
const { syncReportForNotification } = require('./_lib/reportTriage');

function isPreviewWithoutDb() {
  return !hasServiceRoleKey() && !process.env.VERCEL;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Owner-Key, X-Session-Token');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Developer-only: internal system notifications.
  if (!isOwner(req.headers['x-owner-key'])) {
    return res.status(401).json({ ok: false, error: 'Owner access required.' });
  }

  try {
    // 1. GET: Fetch Developer System Notifications
    if (req.method === 'GET') {
      const statusFilter = req.query.status || 'UNREAD';
      let query = '?order=created_at.desc&limit=50';
      if (statusFilter !== 'ALL') {
        query = `?dev_status=eq.${encodeURIComponent(statusFilter)}&order=created_at.desc&limit=50`;
      }

      if (isPreviewWithoutDb()) {
        return res.status(200).json({ ok: true, success: true, notifications: [], previewMode: true });
      }

      try {
        const notifications = await restRequest('system_notifications', { method: 'GET', query });
        return res.status(200).json({ ok: true, success: true, notifications: notifications || [] });
      } catch (dbErr) {
        console.error('GET /api/dev-notifications Supabase query failed:', dbErr);
        const statusCode = !hasServiceRoleKey() ? 503 : 500;
        return res.status(statusCode).json({
          ok: false,
          success: false,
          error: 'Could not load developer notifications from database.',
        });
      }
    }

    // 2. PATCH: Mark Developer Notification as READ / FIXED
    if (req.method === 'PATCH') {
      const { id, devStatus } = req.body || {};
      if (!id) return res.status(400).json({ ok: false, error: 'Notification ID is required.' });

      if (isPreviewWithoutDb()) {
        return res.status(200).json({ ok: true, success: true, notification: null, previewMode: true });
      }

      const nextStatus = devStatus || 'READ';
      try {
        const rows = await restRequest('system_notifications', {
          method: 'PATCH',
          query: `?id=eq.${encodeURIComponent(id)}`,
          body: {
            dev_status: nextStatus,
            read_at: new Date().toISOString(),
          },
        });
        await syncReportForNotification(id, nextStatus, 'owner');
        return res.status(200).json({ ok: true, success: true, notification: rows && rows.length ? rows[0] : null });
      } catch (dbErr) {
        console.error('PATCH /api/dev-notifications Supabase update failed:', dbErr);
        const statusCode = !hasServiceRoleKey() ? 503 : 500;
        return res.status(statusCode).json({
          ok: false,
          success: false,
          error: 'Could not update developer notification in database.',
        });
      }
    }

    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  } catch (err) {
    console.error('API /api/dev-notifications error:', err);
    return res.status(500).json({ ok: false, error: err.message || 'Internal Server Error' });
  }
};
