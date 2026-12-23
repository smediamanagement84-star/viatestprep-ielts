// Minimal server-side Supabase REST client using plain fetch - no
// @supabase/supabase-js dependency needed for the couple of operations these
// payment endpoints require, which keeps this a dependency-free serverless
// function (no npm install step, nothing that can fail a Vercel build).
//
// Uses the SERVICE ROLE key (full read/write, bypasses Row Level Security) -
// this must ONLY ever be read from an environment variable on the server.
// It is never sent to the browser and must never be the same key used in
// index.html (that one is the public anon key, safe to expose; this one is
// not).
const DEFAULT_SUPABASE_URL = 'https://hcmhtxfmvutxtnwdbuur.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhjbWh0eGZtdnV0eHRud2RidXVyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMwNDEwMjYsImV4cCI6MjA5ODYxNzAyNn0.lSW6zw5lS59dZF2MWD7kFQCtuoFtibnyS0x2nyQfZbA';

function getSupabaseUrl() {
  return process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL;
}

function getAnonKey() {
  return process.env.SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;
}

function getServiceRoleKey() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || '';
}

function hasServiceRoleKey() {
  return Boolean(getServiceRoleKey());
}

function assertConfigured() {
  if (!getServiceRoleKey()) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set. Add it in your Vercel project env vars (Supabase dashboard -> Project Settings -> API -> service_role secret).');
  }
}

async function restRequest(table, { method = 'GET', query = '', body, headers = {} } = {}) {
  assertConfigured();
  const serviceKey = getServiceRoleKey();
  const url = `${getSupabaseUrl()}/rest/v1/${table}${query}`;
  const res = await fetch(url, {
    method,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error(`Supabase REST ${method} ${table} returned non-JSON (${res.status}): ${text.slice(0, 120)}`);
    }
  }
  if (!res.ok) {
    const err = new Error(`Supabase REST ${method} ${table} failed: ${res.status} ${text}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

async function restRequestAsUser(table, accessToken, { method = 'GET', query = '', body, headers = {} } = {}) {
  if (!accessToken) throw new Error('User access token is required');
  const anonKey = getAnonKey();
  const url = `${getSupabaseUrl()}/rest/v1/${table}${query}`;
  const res = await fetch(url, {
    method,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error(`Supabase user REST ${method} ${table} returned non-JSON (${res.status}): ${text.slice(0, 120)}`);
    }
  }
  if (!res.ok) {
    const err = new Error(`Supabase user REST ${method} ${table} failed: ${res.status} ${text}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Turns "column X does not exist" (Postgres code 42703, thrown by
// restRequest above whenever a query touches a column this session's
// features expect but the live database doesn't have yet) into an
// actionable message instead of a generic "something went wrong" - this is
// purely an operational hint (which migration to run), not sensitive, so
// it's safe to send to the client rather than only logging it server-side.
function isMissingTableError(err) {
  const msg = String((err && err.message) || err);
  return msg.includes('42P01') || msg.includes('PGRST205') || /relation .* does not exist/i.test(msg) || /Could not find the table/i.test(msg);
}

function friendlyDbError(err) {
  const msg = String((err && err.message) || err);
  if (msg.includes('42703') || /column .* does not exist/i.test(msg) || isMissingTableError(err)) {
    return 'Database schema is out of date - run run-this-migration.sql in your Supabase SQL Editor (see the repo root), then try again.';
  }
  return null;
}

async function insertOrder(order) {
  const rows = await restRequest('orders', { method: 'POST', body: order });
  return rows[0];
}

async function getOrderByTransactionUuid(transactionUuid) {
  const rows = await restRequest('orders', {
    method: 'GET',
    query: `?transaction_uuid=eq.${encodeURIComponent(transactionUuid)}&limit=1`,
  });
  return rows[0] || null;
}

async function markOrderPaid(transactionUuid, gatewayRef) {
  const rows = await restRequest('orders', {
    method: 'PATCH',
    query: `?transaction_uuid=eq.${encodeURIComponent(transactionUuid)}`,
    body: { status: 'paid', gateway_ref: gatewayRef, verified_at: new Date().toISOString() },
  });
  return rows[0];
}

async function markOrderFailed(transactionUuid) {
  const rows = await restRequest('orders', {
    method: 'PATCH',
    query: `?transaction_uuid=eq.${encodeURIComponent(transactionUuid)}`,
    body: { status: 'failed' },
  });
  return rows[0];
}

async function getOrderById(id) {
  const rows = await restRequest('orders', {
    method: 'GET',
    query: `?id=eq.${encodeURIComponent(id)}&limit=1`,
  });
  return rows[0] || null;
}

// Manual QR orders awaiting a human to cross-check them against real wallet
// activity before approving - see /api/payment/manual-submit.js and
// /api/admin/*.
async function listPendingReviewOrders() {
  return restRequest('orders', {
    method: 'GET',
    query: '?status=eq.pending_review&order=created_at.desc',
  });
}

async function markOrderApproved(id, gatewayRef) {
  const rows = await restRequest('orders', {
    method: 'PATCH',
    query: `?id=eq.${encodeURIComponent(id)}`,
    body: { status: 'paid', gateway_ref: gatewayRef || null, verified_at: new Date().toISOString() },
  });
  return rows[0];
}

async function markOrderRejected(id) {
  const rows = await restRequest('orders', {
    method: 'PATCH',
    query: `?id=eq.${encodeURIComponent(id)}`,
    body: { status: 'rejected' },
  });
  return rows[0];
}

async function upsertConsultancy({ name, email, plan_name, duration_days, expires_at }) {
  // Supabase PostgREST upsert via Prefer: resolution=merge-duplicates, keyed
  // on the unique `email` column from schema.sql.
  const rows = await restRequest('consultancies', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    query: '?on_conflict=email',
    body: { name, email, plan_name, duration_days, expires_at },
  });
  return rows[0];
}

// Looks up a consultancy by email - used right after a payment redirect to
// read back the real plan/expiry the *-verify endpoint wrote. Server-side
// only, so `consultancies` never needs an anon-readable RLS policy (see
// schema.sql) - that table holds every paying customer's name, email, plan,
// and subscription expiry.
async function getConsultancyByEmail(email) {
  const rows = await restRequest('consultancies', {
    method: 'GET',
    query: `?email=eq.${encodeURIComponent(email)}&limit=1`,
  });
  return rows[0] || null;
}

// Creates a brand-new, unactivated consultancy row (no plan yet, already
// "expired" so the CRM lock screen shows immediately) tied to a real Supabase
// Auth account. Used by /api/consultancy/register.js right after signup.
async function insertConsultancyShell({ name, email, owner_user_id }) {
  const rows = await restRequest('consultancies', {
    method: 'POST',
    body: {
      name, email, owner_user_id,
      plan_name: 'None',
      duration_days: 0,
      expires_at: new Date(0).toISOString(),
    },
  });
  return rows[0];
}

// Attaches a Supabase Auth account to an existing consultancies row that was
// created before real login existed (a legacy email-only row from a payment
// made prior to this feature). Only ever sets owner_user_id - never touches
// plan_name/expires_at, so a first login can't accidentally reset a paying
// customer's active subscription.
async function claimConsultancyOwner(id, owner_user_id) {
  const rows = await restRequest('consultancies', {
    method: 'PATCH',
    query: `?id=eq.${encodeURIComponent(id)}`,
    body: { owner_user_id },
  });
  return rows[0];
}

async function activateConsultancyTrial(id, { name, trial_phone, google_sub, trial_started_at, trial_ends_at }) {
  const body = {
    plan_name: 'Trial',
    duration_days: 7,
    expires_at: trial_ends_at,
    trial_used: true,
    trial_started_at,
    trial_ends_at,
  };
  if (name) body.name = name;
  if (trial_phone) body.trial_phone = trial_phone;
  if (google_sub) body.google_sub = google_sub;
  const rows = await restRequest('consultancies', {
    method: 'PATCH',
    query: `?id=eq.${encodeURIComponent(id)}`,
    body,
  });
  return rows[0];
}

async function hasPaidOrderForEmail(email) {
  if (!email) return false;
  const rows = await restRequest('orders', {
    method: 'GET',
    query: `?consultancy_email=eq.${encodeURIComponent(email)}&status=eq.paid&select=id&limit=1`,
  });
  return Boolean(rows && rows[0]);
}

async function findTrialClaimConflicts({ canonicalEmail, googleSub, phoneHash, deviceHash, ipHash, consultancyNameNorm }) {
  const safeVal = (v) => String(v || '').replace(/[,()]/g, '').trim();
  const orFilters = [];
  if (canonicalEmail) orFilters.push(`canonical_email.eq.${encodeURIComponent(safeVal(canonicalEmail))}`);
  if (googleSub) orFilters.push(`google_sub.eq.${encodeURIComponent(safeVal(googleSub))}`);
  if (phoneHash) orFilters.push(`phone_hash.eq.${encodeURIComponent(safeVal(phoneHash))}`);
  if (deviceHash) orFilters.push(`device_hash.eq.${encodeURIComponent(safeVal(deviceHash))}`);
  if (consultancyNameNorm) orFilters.push(`consultancy_name_norm.eq.${encodeURIComponent(safeVal(consultancyNameNorm))}`);

  let matches = [];
  if (orFilters.length > 0) {
    const query = `?or=(${orFilters.join(',')})&select=id,canonical_email,google_sub,phone_hash,device_hash,consultancy_name_norm,created_at&limit=5`;
    const rows = await restRequest('trial_claims', { method: 'GET', query });
    if (Array.isArray(rows)) matches = matches.concat(rows);
  }

  if (ipHash) {
    const cutoffIso = new Date(Date.now() - 14 * 86400000).toISOString();
    const ipQuery = `?ip_hash=eq.${encodeURIComponent(ipHash)}&created_at=gte.${encodeURIComponent(cutoffIso)}&select=id,ip_hash,created_at&limit=1`;
    const ipRows = await restRequest('trial_claims', { method: 'GET', query: ipQuery });
    if (Array.isArray(ipRows) && ipRows[0]) {
      matches.push({ ...ipRows[0], _ipMatch: true });
    }
  }

  if (matches.length === 0) return null;

  for (const row of matches) {
    if (canonicalEmail && row.canonical_email === canonicalEmail) return { reason: 'email', message: 'A 7-day free trial has already been claimed using this email / Google account.' };
    if (googleSub && row.google_sub === googleSub) return { reason: 'google', message: 'A 7-day free trial has already been claimed using this Google account.' };
    if (phoneHash && row.phone_hash === phoneHash) return { reason: 'phone', message: 'A 7-day free trial has already been claimed with this phone number.' };
    if (consultancyNameNorm && row.consultancy_name_norm === consultancyNameNorm) return { reason: 'name', message: 'A 7-day free trial has already been claimed for this consultancy name.' };
    if (deviceHash && row.device_hash === deviceHash) return { reason: 'device', message: 'A 7-day free trial has already been claimed from this browser/device. Only one free trial is allowed per consultancy.' };
    if (row._ipMatch) return { reason: 'network', message: 'A 7-day free trial was already started recently from this network. Only one free trial is allowed per consultancy.' };
  }
  return { reason: 'duplicate', message: 'A 7-day free trial has already been claimed.' };
}

async function insertTrialClaim(claim) {
  const rows = await restRequest('trial_claims', { method: 'POST', body: claim });
  return rows[0];
}

// Looks up a single student by their private access_token (the secret half of
// their "?student=<token>" login link). Done server-side with the service role
// key so we never need a public RLS SELECT policy on the whole `students`
// table just to support this one lookup - that would let anyone holding the
// anon key page through every consultancy's entire roster.
async function getStudentByAccessToken(token) {
  // ONLY the secret, random access_token counts as a login credential. A
  // student's id ("st-<timestamp>") or display id ("VTP-0001") is guessable
  // and must never work here - anyone could otherwise enumerate them and log
  // in as someone else. Real tokens are UUIDs, so very short values are
  // rejected outright.
  if (typeof token !== 'string' || token.length < 16) return null;
  const rows = await restRequest('students', {
    method: 'GET',
    query: `?access_token=eq.${encodeURIComponent(token)}&limit=1`,
  });
  return (rows && rows[0]) ? rows[0] : null;
}

async function getStudentById(id) {
  const rows = await restRequest('students', {
    method: 'GET',
    query: `?id=eq.${encodeURIComponent(id)}&limit=1`,
  });
  return rows[0] || null;
}

async function getConsultancyById(id) {
  if (!id) return null;
  const rows = await restRequest('consultancies', {
    method: 'GET',
    query: `?id=eq.${encodeURIComponent(id)}&select=id,name&limit=1`,
  });
  return (rows && rows[0]) ? rows[0] : null;
}

// Self-serve students (consultancy_id NULL) are looked up by their Supabase
// Auth id, not an access_token - they log in with their own email+password.
async function getStudentByAuthUserId(userId) {
  const rows = await restRequest('students', {
    method: 'GET',
    query: `?auth_user_id=eq.${encodeURIComponent(userId)}&limit=1`,
  });
  return rows[0] || null;
}

async function getStudentByEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return null;
  const escaped = clean.replace(/[\\%_]/g, '\\$&');
  const rows = await restRequest('students', {
    method: 'GET',
    query: `?email=ilike.${encodeURIComponent(escaped)}&limit=10`,
  });
  if (!Array.isArray(rows)) return null;
  return rows.find(r => String((r && r.email) || '').trim().toLowerCase() === clean) || null;
}

// Links an unclaimed consultancy roster row (auth_user_id IS NULL) to a
// verified Supabase Auth user so their mock history and grades stay unified.
async function claimStudentAuthUser(studentId, authUserId) {
  if (!studentId || !authUserId) return null;
  const rows = await restRequest('students', {
    method: 'PATCH',
    query: `?id=eq.${encodeURIComponent(studentId)}&auth_user_id=is.null`,
    body: { auth_user_id: authUserId },
  });
  return (rows && rows[0]) ? rows[0] : null;
}

// Creates a free, self-serve student row - no consultancy, no expiry (there's
// no paid plan for individuals yet; access_expires_at stays NULL, which every
// expiry check in this app treats as "never expires").
async function insertSelfServeStudent({ name, email, auth_user_id, student_id }) {
  const rows = await restRequest('students', {
    method: 'POST',
    body: {
      name, email, auth_user_id, student_id,
      consultancy_id: null,
      access_expires_at: null,
      access_level: 'full',
      status: 'Active',
    },
  });
  return rows[0];
}

async function insertMockResult(result) {
  const rows = await restRequest('mock_history', { method: 'POST', body: result });
  return rows[0];
}

// A student's own full attempt history (bands + per-question answer review),
// newest first - backs /api/student/index.js (?action=reports) so a student can see their own
// past answers in the app instead of only in that browser's localStorage.
async function getMockHistoryByStudentId(studentId) {
  return restRequest('mock_history', {
    method: 'GET',
    query: `?student_id=eq.${encodeURIComponent(studentId)}&order=completed_at.desc`,
  });
}

// A student's own logged speaking-interview grades - same "own reports in the
// app" purpose as getMockHistoryByStudentId above, for the CRM's Live
// Speaking Grader results instead of automated Reading/Listening/Writing.
async function getSpeakingGradesByStudentId(studentId) {
  return restRequest('speaking_grades', {
    method: 'GET',
    query: `?student_id=eq.${encodeURIComponent(studentId)}&order=created_at.desc`,
  });
}

// Everything below backs the CRM's owner-bypass mode (index.html's
// "?ownerkey=" link, consultancyId === '__owner__') now that RLS is enabled
// on students/mock_history/speaking_grades (see security-rls.sql). That mode
// has no real Supabase Auth session for auth.uid()-based policies to match,
// so its cross-tenant reads/writes go through here (service role, bypasses
// RLS) instead of the anon key directly from the browser.
async function listAllStudents() {
  return restRequest('students', { method: 'GET' });
}

async function listAllMockHistory() {
  return restRequest('mock_history', { method: 'GET' });
}

async function listAllSpeakingGrades() {
  return restRequest('speaking_grades', { method: 'GET' });
}

function stripMissingColumnFromPayload(payload, errMessage) {
  if (!payload || typeof payload !== 'object') return { clean: null, strippedField: null };
  const clean = { ...payload };
  const match = String(errMessage).match(/column (?:students\.)?([a-z0-9_]+) does not exist/i) ||
                String(errMessage).match(/Could not find the '([a-z0-9_]+)' column/i);
  if (match && match[1] && match[1] in clean) {
    console.warn(`[Supabase Schema Fallback] Stripping unmigrated column '${match[1]}' from REST write.`);
    delete clean[match[1]];
    return { clean, strippedField: match[1] };
  }
  return { clean: null, strippedField: null };
}

async function insertStudentAdmin(fields) {
  let currentFields = { ...fields };
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const rows = await restRequest('students', { method: 'POST', body: currentFields });
      return rows[0];
    } catch (err) {
      const { clean, strippedField } = stripMissingColumnFromPayload(currentFields, err.message);
      if (clean && strippedField) {
        currentFields = clean;
      } else {
        throw err;
      }
    }
  }
}

async function updateStudentAdmin(id, fields) {
  let currentFields = { ...fields };
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const rows = await restRequest('students', {
        method: 'PATCH',
        query: `?id=eq.${encodeURIComponent(id)}`,
        body: currentFields,
      });
      if (rows && rows.length > 0) {
        return rows[0];
      }
      break;
    } catch (err) {
      const { clean, strippedField } = stripMissingColumnFromPayload(currentFields, err.message);
      if (clean && strippedField) {
        currentFields = clean;
      } else {
        throw err;
      }
    }
  }

  // Auto-upsert fallback if row didn't exist in Supabase DB yet
  let insertPayload = { id, ...currentFields };
  if (!insertPayload.name) insertPayload.name = 'Student';
  if (!insertPayload.email) insertPayload.email = `${id}@student.local`;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const inserted = await restRequest('students', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: insertPayload,
      });
      return inserted ? inserted[0] : null;
    } catch (err) {
      const { clean, strippedField } = stripMissingColumnFromPayload(insertPayload, err.message);
      if (clean && strippedField) {
        insertPayload = clean;
      } else {
        throw err;
      }
    }
  }
}

async function deleteStudentAdmin(id) {
  await restRequest('students', { method: 'DELETE', query: `?id=eq.${encodeURIComponent(id)}` });
}

async function insertSpeakingGradeAdmin(fields) {
  const rows = await restRequest('speaking_grades', { method: 'POST', body: fields });
  return rows[0];
}

async function updateWritingGradeAdmin(studentId, testName, fields) {
  const rows = await restRequest('mock_history', {
    method: 'PATCH',
    query: `?student_id=eq.${encodeURIComponent(studentId)}&test_name=eq.${encodeURIComponent(testName)}&module_type=eq.writing`,
    body: fields,
  });
  return rows[0];
}

async function getWritingPracticeByStudentId(studentId) {
  try {
    return await restRequest('writing_practice_submissions', {
      method: 'GET',
      query: `?student_id=eq.${encodeURIComponent(studentId)}&order=submitted_at.desc`,
    });
  } catch (err) {
    if (isMissingTableError(err)) return [];
    throw err;
  }
}

async function listWritingPracticeByConsultancy(consultancyId) {
  try {
    return await restRequest('writing_practice_submissions', {
      method: 'GET',
      query: `?consultancy_id=eq.${encodeURIComponent(consultancyId)}&order=submitted_at.desc`,
    });
  } catch (err) {
    if (isMissingTableError(err)) return [];
    throw err;
  }
}

async function listAllWritingPractice() {
  try {
    return await restRequest('writing_practice_submissions', {
      method: 'GET',
      query: '?order=submitted_at.desc',
    });
  } catch (err) {
    if (isMissingTableError(err)) return [];
    throw err;
  }
}

async function getWritingPracticeById(id) {
  const rows = await restRequest('writing_practice_submissions', {
    method: 'GET',
    query: `?id=eq.${encodeURIComponent(id)}&limit=1`,
  });
  return rows[0] || null;
}

async function upsertWritingPracticeSubmission(sub) {
  const rows = await restRequest('writing_practice_submissions', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    query: '?on_conflict=id',
    body: sub,
  });
  return rows[0];
}

async function updateWritingPracticeReview(id, fields) {
  const rows = await restRequest('writing_practice_submissions', {
    method: 'PATCH',
    query: `?id=eq.${encodeURIComponent(id)}`,
    body: { ...fields, updated_at: new Date().toISOString() },
  });
  return rows[0] || null;
}

module.exports = {
  // Exported because api/reports.js, api/dev-notifications.js and api/keepalive.js
  // import it - it was missing, so those endpoints failed on every call.
  restRequest,
  restRequestAsUser,
  hasServiceRoleKey,
  isMissingTableError,
  insertOrder,
  getOrderByTransactionUuid,
  getOrderById,
  markOrderPaid,
  markOrderFailed,
  listPendingReviewOrders,
  markOrderApproved,
  markOrderRejected,
  upsertConsultancy,
  getConsultancyByEmail,
  insertConsultancyShell,
  claimConsultancyOwner,
  activateConsultancyTrial,
  hasPaidOrderForEmail,
  findTrialClaimConflicts,
  insertTrialClaim,
  getStudentByAccessToken,
  getStudentById,
  getConsultancyById,
  getStudentByAuthUserId,
  getStudentByEmail,
  claimStudentAuthUser,
  insertSelfServeStudent,
  insertMockResult,
  getMockHistoryByStudentId,
  getSpeakingGradesByStudentId,
  friendlyDbError,
  listAllStudents,
  listAllMockHistory,
  listAllSpeakingGrades,
  insertStudentAdmin,
  updateStudentAdmin,
  deleteStudentAdmin,
  insertSpeakingGradeAdmin,
  updateWritingGradeAdmin,
  getWritingPracticeByStudentId,
  listWritingPracticeByConsultancy,
  listAllWritingPractice,
  getWritingPracticeById,
  upsertWritingPracticeSubmission,
  updateWritingPracticeReview,
};
