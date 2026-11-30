// Server-side RBAC, tenant scoping & password hashing for /api/crm/[action].js.
// Every consultancy-scoped action takes consultancyId STRICTLY from the
// verified X-Session-Token (caller.id), NEVER from request body or query.
const crypto = require('crypto');
const { getCaller } = require('../_lib/callerAuth');
const { restRequest, friendlyDbError, hasServiceRoleKey } = require('../_lib/supabaseAdmin');

const STAFF_ROLES = ['admin', 'counsellor', 'teacher', 'accountant'];

const ROLE_PERMISSIONS = {
  owner: ['*'],
  admin: ['*'],
  counsellor: [
    'notes:read', 'notes:write',
    'installments:read',
    'batches:read', 'batches:write',
    'parent_links:manage',
    'csv:import',
    'inquiry:stats',
  ],
  teacher: [
    'notes:read', 'notes:write',
    'batches:read', 'batches:write',
    'parent_links:manage',
  ],
  accountant: [
    'notes:read',
    'installments:read', 'installments:write',
    'inquiry:stats',
  ],
};

function effectiveRole(caller) {
  if (!caller) return null;
  if (caller.role === 'owner') return 'owner';
  if (caller.role === 'consultancy') return caller.staffRole || 'admin';
  return null;
}

function hasPermission(caller, permission) {
  const role = effectiveRole(caller);
  if (!role) return false;
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes('*') || perms.includes(permission);
}

function requireConsultancyCaller(req, res, permission) {
  const caller = getCaller(req);
  if (!caller) {
    res.status(401).json({ ok: false, error: 'Authentication required. Please log in.' });
    return null;
  }
  if (caller.role !== 'owner' && caller.role !== 'consultancy') {
    res.status(403).json({ ok: false, error: 'Consultancy access required.' });
    return null;
  }
  if (permission && !hasPermission(caller, permission)) {
    res.status(403).json({ ok: false, error: `Your role (${effectiveRole(caller)}) does not have permission for this action.` });
    return null;
  }

  const isOwner = caller.role === 'owner';
  const consultancyId = isOwner
    ? ((req.query && req.query.consultancyId) || (req.body && req.body.consultancyId) || null)
    : caller.id;

  return { caller, isOwner, consultancyId, role: effectiveRole(caller) };
}

async function verifyStudentOwnership(studentId, consultancyId, isOwner) {
  if (!studentId) return null;
  const rows = await restRequest('students', {
    method: 'GET',
    query: `?id=eq.${encodeURIComponent(studentId)}&limit=1`,
  });
  const student = rows && rows[0] ? rows[0] : null;
  if (!student) return null;
  if (!isOwner && String(student.consultancy_id) !== String(consultancyId)) {
    return 'forbidden';
  }
  return student;
}

function normalizePhone10(phone) {
  const digits = String(phone || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('977') && digits.length >= 13) return digits.slice(3, 13);
  if (digits.startsWith('0') && digits.length === 11) return digits.slice(1);
  if (digits.length > 10) return digits.slice(-10);
  return digits;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string' || !storedHash.includes(':')) return false;
  const [salt, hex] = storedHash.split(':');
  if (!salt || !hex) return false;
  try {
    const expected = Buffer.from(hex, 'hex');
    const actual = crypto.scryptSync(String(password || ''), salt, 64);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch (e) {
    return false;
  }
}

function clip(val, maxLen) {
  return String(val == null ? '' : val).trim().slice(0, maxLen);
}

function sendError(res, err, fallbackMsg) {
  const friendly = friendlyDbError(err);
  if (friendly) return res.status(500).json({ ok: false, error: friendly });
  return res.status(500).json({ ok: false, error: fallbackMsg || 'Server error' });
}

function dbReady() {
  return typeof hasServiceRoleKey === 'function'
    ? hasServiceRoleKey()
    : Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

module.exports = {
  STAFF_ROLES,
  ROLE_PERMISSIONS,
  effectiveRole,
  hasPermission,
  requireConsultancyCaller,
  verifyStudentOwnership,
  normalizePhone10,
  hashPassword,
  verifyPassword,
  clip,
  sendError,
  dbReady,
};
