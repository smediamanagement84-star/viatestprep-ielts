// Phase 3 Server API, Cross-Tenant Isolation, RBAC & UI Integration Tests.
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const API = path.join(ROOT, 'api');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key';
process.env.OWNER_BYPASS_KEY = 'owner-test-key';
delete process.env.SESSION_TOKEN_SECRET;

let pass = 0, fail = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  PASS  ' + label); }
  else { fail++; console.log('  FAIL  ' + label); }
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ---- In-memory Supabase REST stub ----------------------------------------
const db = {
  consultancies: [
    { id: 'C1', name: 'Himalaya IELTS', plan_name: 'Starter Plan', expires_at: '2099-01-01T00:00:00Z' },
    { id: 'C2', name: 'Everest Abroad', plan_name: 'Growth Plan', expires_at: '2099-01-01T00:00:00Z' },
  ],
  students: [
    { id: 'S1', consultancy_id: 'C1', name: 'Aarav Shrestha', email: 'aarav@c1.test', phone: '9841398745', student_id: 'VTP-0001', target_band: 7.5, stage: 'Enrolled', status: 'Active', activity_log: [] },
    { id: 'S2', consultancy_id: 'C2', name: 'Bikash Thapa', email: 'bikash@c2.test', phone: '9803112233', student_id: 'VTP-0002', target_band: 7.0, stage: 'Enrolled', status: 'Active', activity_log: [] },
  ],
  student_notes: [],
  fee_installments: [],
  batches: [],
  batch_attendance: [],
  parent_report_links: [],
  consultancy_members: [],
  mock_history: [
    { student_id: 'S1', test_name: 'Mock 1', module_type: 'reading', reading_band: 7.0, completed_at: '2026-10-01T00:00:00Z' },
    { student_id: 'S1', test_name: 'Mock 2', module_type: 'writing', writing_band: 7.5, completed_at: '2026-10-10T00:00:00Z' },
  ],
  speaking_grades: [
    { student_id: 'S1', cue_card_title: 'Hometown', overall_band: 7.0, created_at: '2026-10-12T00:00:00Z' },
  ],
};

function applyFilters(rows, queryStr) {
  let out = [...rows];
  const raw = String(queryStr || '').replace(/^\?/, '');
  if (!raw) return out;
  raw.split('&').forEach(part => {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) return;
    const k = part.slice(0, eqIdx);
    const v = decodeURIComponent(part.slice(eqIdx + 1));
    if (v.startsWith('eq.')) {
      const target = v.slice(3);
      out = out.filter(r => String(r[k]) === target);
    } else if (k === 'limit') {
      const lim = parseInt(v, 10);
      if (!isNaN(lim)) out = out.slice(0, lim);
    }
  });
  return out;
}

const fakeAdmin = {
  hasServiceRoleKey: () => true,
  friendlyDbError: () => null,
  restRequest: async (table, opts = {}) => {
    const method = (opts.method || 'GET').toUpperCase();
    const rows = db[table] || (db[table] = []);
    if (method === 'GET') {
      return applyFilters(rows, opts.query);
    }
    if (method === 'POST') {
      const input = Array.isArray(opts.body) ? opts.body : [opts.body];
      const created = input.map((item, idx) => {
        if (table === 'batch_attendance' && /on_conflict=batch_id,student_id,session_date/.test(opts.query || '')) {
          const existingIdx = rows.findIndex(r => r.batch_id === item.batch_id && r.student_id === item.student_id && r.session_date === item.session_date);
          if (existingIdx >= 0) {
            rows[existingIdx] = { ...rows[existingIdx], ...item };
            return rows[existingIdx];
          }
        }
        const row = {
          id: item.id || `${table}-${rows.length + 1 + idx}`,
          created_at: item.created_at || new Date().toISOString(),
          ...item,
        };
        rows.push(row);
        return row;
      });
      return created;
    }
    if (method === 'PATCH') {
      const matched = applyFilters(rows, opts.query);
      matched.forEach(r => Object.assign(r, opts.body));
      return matched;
    }
    if (method === 'DELETE') {
      const matched = new Set(applyFilters(rows, opts.query));
      db[table] = rows.filter(r => !matched.has(r));
      return [];
    }
    return [];
  },
};

const pAdmin = require.resolve(path.join(API, '_lib/supabaseAdmin.js'));
require.cache[pAdmin] = { id: pAdmin, filename: pAdmin, loaded: true, exports: fakeAdmin };

const { signSession } = require(path.join(API, '_lib/sessionToken.js'));
const crmRouter = require(path.join(API, 'crm/[action].js'));
const { _resetRateLimit } = require(path.join(API, '_crm/inquiry.js'));

function mockRes() {
  const r = { code: 200, body: undefined, headers: {} };
  r.status = (c) => { r.code = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.send = (b) => { r.body = b; return r; };
  r.setHeader = (k, v) => { r.headers[k] = v; return r; };
  r.end = () => r;
  return r;
}

async function callCrm(action, { method = 'GET', headers = {}, query = {}, body, socket } = {}) {
  const res = mockRes();
  await crmRouter({ method, headers, query: { action, ...query }, body, socket }, res);
  return res;
}

const tokC1 = (extra) => ({ 'x-session-token': signSession('consultancy', 'C1', undefined, extra) });
const tokC2 = (extra) => ({ 'x-session-token': signSession('consultancy', 'C2', undefined, extra) });
const tokStud = () => ({ 'x-session-token': signSession('student', 'S1') });

function boot(url = 'https://viatestprep.test/', storage = {}, fetchImpl) {
  const vc = new VirtualConsole();
  const errors = [];
  vc.on('jsdomError', (e) => { if (!/Not implemented/.test(e.message)) errors.push(e.message); });
  const dom = new JSDOM(html, {
    url,
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(w) {
      Object.entries(storage).forEach(([k, v]) => w.localStorage.setItem(k, v));
      w.IELTS_TEST_DATA = {};
      w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.HTMLCanvasElement.prototype.getContext = () => null;
      w.scrollTo = () => {}; w.alert = () => {}; w.confirm = () => true;
      w.print = () => { w.__printed = true; };
      w.URL.createObjectURL = () => 'blob:mock';
      w.supabase = {
        createClient: () => ({
          auth: {
            onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
            getSession: async () => ({ data: { session: null } }),
          },
          from: () => ({
            select: () => ({ eq: async () => ({ data: null, error: { message: 'offline-test' } }) }),
            update: () => ({ eq: async () => ({ data: [{ id: 'ok' }], error: null }) }),
            upsert: async () => ({ data: [{ id: 'ok' }], error: null }),
            insert: async () => ({ data: [{ id: 'ok' }], error: null }),
          }),
        }),
      };
      w.fetch = fetchImpl || (async () => ({ ok: true, status: 200, json: async () => ({ ok: true, reports: [], submissions: [], orders: [], notifications: [], batches: [], installments: [], links: [], members: [], notes: [] }) }));
    },
  });
  return { dom, w: dom.window, d: dom.window.document, errors };
}

(async () => {
  console.log('1. Serverless router safety & authentication enforcement');
  {
    const rUnknown = await callCrm('nonexistent');
    const rProto = await callCrm('__proto__');
    const rCtor = await callCrm('constructor');
    ok(rUnknown.code === 404 && rProto.code === 404 && rCtor.code === 404, 'unknown/prototype action names return 404');

    const rNoAuth = await callCrm('notes', { query: { studentId: 'S1' } });
    const rStudAuth = await callCrm('notes', { headers: tokStud(), query: { studentId: 'S1' } });
    ok(rNoAuth.code === 401 && rStudAuth.code === 403, 'unauthenticated -> 401; student token -> 403 on CRM routes');
  }

  console.log('2. Cross-tenant isolation (Consultancy A cannot read/write Consultancy B data)');
  {
    // C2 tries to read/write notes on C1's student S1 (even passing consultancyId: 'C1' in body/query)
    const rNoteRead = await callCrm('notes', { headers: tokC2(), query: { studentId: 'S1', consultancyId: 'C1' } });
    const rNoteWrite = await callCrm('notes', { method: 'POST', headers: tokC2(), body: { studentId: 'S1', consultancyId: 'C1', text: 'Hack note' } });
    ok(rNoteRead.code === 403 && rNoteWrite.code === 403, 'Consultancy B blocked (403) from reading/writing notes for Consultancy A student');

    // C1 creates a batch, installment, and parent link
    const bRes = await callCrm('batches', { method: 'POST', headers: tokC1(), body: { name: 'Morning 7AM', consultancyId: 'C2' } });
    ok(bRes.code === 200 && bRes.body.batch.consultancy_id === 'C1', 'POST batches forces consultancy_id from token (ignores body.consultancyId)');
    const c1BatchId = bRes.body.batch.id;

    // C2 tries to PATCH C1's batch or assign C2/C1 students to it
    const bCrossPatch = await callCrm('batches', { method: 'PATCH', headers: tokC2(), body: { batchId: c1BatchId, name: 'Hijacked' } });
    const attCrossGet = await callCrm('attendance', { headers: tokC2(), query: { batchId: c1BatchId } });
    const attCrossPost = await callCrm('attendance', { method: 'POST', headers: tokC2(), body: { batchId: c1BatchId, sessionDate: '2026-11-26', records: [{ studentId: 'S1', status: 'present' }] } });
    ok(bCrossPatch.code === 403 && attCrossGet.code === 403 && attCrossPost.code === 403, 'Consultancy B blocked from modifying/reading Consultancy A batches & attendance');

    // Installment cross-tenant test
    const instRes = await callCrm('installments', { method: 'POST', headers: tokC1(), body: { studentId: 'S1', title: '1st Fee', amount: 8000, dueDate: '2026-10-01' } });
    ok(instRes.code === 200 && instRes.body.installment.consultancy_id === 'C1', 'C1 creates fee installment');
    const c1InstId = instRes.body.installment.id;
    const instCrossPatch = await callCrm('installments', { method: 'PATCH', headers: tokC2(), body: { installmentId: c1InstId, status: 'paid' } });
    const instCrossDel = await callCrm('installments', { method: 'DELETE', headers: tokC2(), body: { installmentId: c1InstId } });
    ok(instCrossPatch.code === 403 && instCrossDel.code === 403, 'Consultancy B cannot update/delete Consultancy A installments');

    // Parent link cross-tenant test
    const plCross = await callCrm('parent-link', { method: 'POST', headers: tokC2(), body: { studentId: 'S1' } });
    ok(plCross.code === 403, 'Consultancy B cannot generate parent link for Consultancy A student');
  }

  console.log('3. Notes & Fee Installments overdue calculation');
  {
    const postNote = await callCrm('notes', { method: 'POST', headers: tokC1({ staffName: 'Suman Sir', staffRole: 'counsellor' }), body: { studentId: 'S1', text: 'Reviewed speaking mock' } });
    const getNotes = await callCrm('notes', { headers: tokC1(), query: { studentId: 'S1' } });
    ok(postNote.code === 200 && getNotes.code === 200 && getNotes.body.notes.length === 1 && getNotes.body.notes[0].author_name === 'Suman Sir', 'Notes POST & GET store and return author metadata');

    const getInst = await callCrm('installments', { headers: tokC1() });
    ok(getInst.code === 200 && getInst.body.installments.length === 1 && getInst.body.installments[0].isOverdue === true, 'Past-due unpaid installment flagged isOverdue=true');
  }

  console.log('4. Staff Logins & Server-Side RBAC (counsellor / teacher / accountant / admin)');
  {
    // Non-admin staff cannot access /api/crm/staff
    const nonAdminStaffList = await callCrm('staff', { headers: tokC1({ staffRole: 'counsellor' }) });
    ok(nonAdminStaffList.code === 403, 'Counsellor blocked from staff management');

    // Admin creates counsellor, teacher, accountant
    const s1 = await callCrm('staff', { method: 'POST', headers: tokC1(), body: { name: 'Riya Counsellor', email: 'riya@c1.test', role: 'counsellor', password: 'Password123' } });
    const s2 = await callCrm('staff', { method: 'POST', headers: tokC1(), body: { name: 'Kiran Teacher', email: 'kiran@c1.test', role: 'teacher', password: 'Password123' } });
    const s3 = await callCrm('staff', { method: 'POST', headers: tokC1(), body: { name: 'Hari Accountant', email: 'hari@c1.test', role: 'accountant', password: 'Password123' } });
    ok(s1.code === 200 && !s1.body.member.password_hash && s2.code === 200 && s3.code === 200, 'Admin creates staff members and password_hash is never exposed');

    // Login as teacher
    const badLogin = await callCrm('staff-login', { method: 'POST', body: { email: 'kiran@c1.test', password: 'wrong' } });
    const teacherLogin = await callCrm('staff-login', { method: 'POST', body: { email: 'kiran@c1.test', password: 'Password123' } });
    ok(badLogin.code === 401 && teacherLogin.code === 200 && teacherLogin.body.staffRole === 'teacher', 'staff-login rejects wrong password and issues signed token for teacher');

    const teacherHeaders = { 'x-session-token': teacherLogin.body.sessionToken };
    const tCanNote = await callCrm('notes', { method: 'POST', headers: teacherHeaders, body: { studentId: 'S1', text: 'Teacher note' } });
    const tNoInstallments = await callCrm('installments', { headers: teacherHeaders });
    const tNoCsv = await callCrm('csv-import', { method: 'POST', headers: teacherHeaders, body: { rows: [] } });
    ok(tCanNote.code === 200 && tNoInstallments.code === 403 && tNoCsv.code === 403, 'Teacher can write notes but is blocked from billing (403) & CSV import (403)');

    // Accountant login & permissions
    const accLogin = await callCrm('staff-login', { method: 'POST', body: { email: 'hari@c1.test', password: 'Password123' } });
    const accHeaders = { 'x-session-token': accLogin.body.sessionToken };
    const aCanInstallment = await callCrm('installments', { headers: accHeaders });
    const aNoNotesWrite = await callCrm('notes', { method: 'POST', headers: accHeaders, body: { studentId: 'S1', text: 'Should fail' } });
    const aNoBatches = await callCrm('batches', { headers: accHeaders });
    ok(aCanInstallment.code === 200 && aNoNotesWrite.code === 403 && aNoBatches.code === 403, 'Accountant can read installments but is blocked from writing notes & batches');

    // Deactivated staff cannot log in
    await callCrm('staff', { method: 'PATCH', headers: tokC1(), body: { memberId: s2.body.member.id, is_active: false } });
    const disabledLogin = await callCrm('staff-login', { method: 'POST', body: { email: 'kiran@c1.test', password: 'Password123' } });
    ok(disabledLogin.code === 403, 'Deactivated staff account is rejected (403)');

    // C2 admin cannot delete C1 staff
    const crossStaffDel = await callCrm('staff', { method: 'DELETE', headers: tokC2(), body: { memberId: s1.body.member.id } });
    ok(crossStaffDel.code === 403, 'Consultancy B cannot delete Consultancy A staff');
  }

  console.log('5. Public Inquiry Capture (spam protection, dedupe & source tracking)');
  {
    _resetRateLimit();
    const infoRes = await callCrm('inquiry-info', { query: { consultancyId: 'C1' } });
    ok(infoRes.code === 200 && infoRes.body.consultancy.name === 'Himalaya IELTS', 'inquiry-info returns consultancy name');

    const spamHp = await callCrm('inquiry', {
      method: 'POST',
      body: { consultancyId: 'C1', name: 'Bot', phone: '9800000001', website: 'http://spam.example' },
    });
    const spamFast = await callCrm('inquiry', {
      method: 'POST',
      body: { consultancyId: 'C1', name: 'Fast Bot', phone: '9800000002', formRenderedAt: Date.now() - 200 },
    });
    ok(spamHp.code === 400 && spamFast.code === 429, 'Honeypot trap returns 400; sub-1.2s bot submission returns 429');

    const legit = await callCrm('inquiry', {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.10' },
      body: { consultancyId: 'C1', name: 'Anisha Rai', phone: '+977 9811223344', source: 'Facebook', targetBand: 7.5, formRenderedAt: Date.now() - 3000 },
    });
    ok(legit.code === 200 && legit.body.student.stage === 'Inquiry' && legit.body.student.source === 'Facebook', 'Valid inquiry creates student at Inquiry stage with Facebook source');

    // Duplicate Nepal phone returns graceful duplicate response without creating 2nd student
    const dupRes = await callCrm('inquiry', {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.11' },
      body: { consultancyId: 'C1', name: 'Anisha Again', phone: '9811223344', source: 'Walk-in', formRenderedAt: Date.now() - 3000 },
    });
    ok(dupRes.code === 200 && dupRes.body.duplicate === true, 'Duplicate Nepal phone inquiry deduplicates cleanly');

    // Rate limiting after 5 hits from same IP
    _resetRateLimit();
    for (let i = 0; i < 5; i++) {
      await callCrm('inquiry', {
        method: 'POST',
        headers: { 'x-forwarded-for': '198.51.100.5' },
        body: { consultancyId: 'C1', name: 'RateUser ' + i, phone: `980000100${i}`, source: 'Walk-in', formRenderedAt: Date.now() - 5000 },
      });
    }
    const rateBlocked = await callCrm('inquiry', {
      method: 'POST',
      headers: { 'x-forwarded-for': '198.51.100.5' },
      body: { consultancyId: 'C1', name: 'RateUser 6', phone: '9800001006', source: 'Walk-in', formRenderedAt: Date.now() - 5000 },
    });
    ok(rateBlocked.code === 429, 'Rate limit blocks 6th inquiry from same IP within window (429)');
  }

  console.log('6. Attendance & Shareable Parent Progress Report (random, revocable, expiring)');
  {
    const c1Batch = db.batches.find(b => b.consultancy_id === 'C1');
    const attSave = await callCrm('attendance', {
      method: 'POST',
      headers: tokC1(),
      body: { batchId: c1Batch.id, sessionDate: '2026-11-26', records: [{ studentId: 'S1', status: 'present' }] },
    });
    ok(attSave.code === 200 && attSave.body.records.length === 1, 'Attendance saved for C1 batch');

    const linkRes = await callCrm('parent-link', { method: 'POST', headers: tokC1(), body: { studentId: 'S1', expiresDays: 14 } });
    ok(linkRes.code === 200 && linkRes.body.link.token.length >= 24, 'Random high-entropy parent link created');
    const token = linkRes.body.link.token;

    const viewRes = await callCrm('parent-report', { query: { token } });
    ok(viewRes.code === 200 && viewRes.body.report.studentName === 'Aarav Shrestha' && viewRes.body.report.scores.length === 3 && viewRes.body.report.attendance.present === 1,
      'Parent progress report returns scores, attendance summary, and student name');
    ok(!viewRes.body.report.email && !viewRes.body.report.access_token && !viewRes.body.report.password_hash,
      'Parent report omits private student email, access token, and secrets');

    // Revoke link
    await callCrm('parent-link', { method: 'DELETE', headers: tokC1(), body: { linkId: linkRes.body.link.id } });
    const afterRevoke = await callCrm('parent-report', { query: { token } });
    ok(afterRevoke.code === 410, 'Revoked parent link returns 410 Gone');

    // Expired link
    const expToken = 'expiredtoken12345678901234567890';
    db.parent_report_links.push({
      id: 'pl-exp', consultancy_id: 'C1', student_id: 'S1', token: expToken,
      expires_at: '2020-01-01T00:00:00Z', revoked_at: null,
    });
    const afterExp = await callCrm('parent-report', { query: { token: expToken } });
    ok(afterExp.code === 410, 'Expired parent link returns 410 Gone');
  }

  console.log('7. Server CSV Import (email + normalized Nepal phone dedupe + seat capacity)');
  {
    // C1 is on Starter Plan (capacity 10) and currently has ~7 students in db
    const csvRes = await callCrm('csv-import', {
      method: 'POST',
      headers: tokC1(),
      body: {
        rows: [
          { name: 'Dup Email', email: 'aarav@c1.test', phone: '9899999999' },
          { name: 'Dup Phone', email: 'newemail@c1.test', phone: '+977 9841398745' }, // same as S1 9841398745
          { name: 'Fresh One', email: 'fresh1@c1.test', phone: '9866778899', targetBand: 7.5 },
          { name: 'Bad Row', email: 'not-an-email', phone: '9800000000' },
        ],
      },
    });
    ok(csvRes.code === 200 && csvRes.body.added === 1 && csvRes.body.skippedDuplicate === 2 && csvRes.body.skippedInvalid === 1,
      'CSV import adds valid new row, dedupes email + Nepal phone, and skips invalid row');
  }

  console.log('8. Frontend JSDOM checks: Public Inquiry (?inquiry=), Parent Report (?parent=), Batches, Installments, CSV Preview & Staff RBAC');
  {
    // 8a. ?inquiry=C1&source=Facebook
    const inqBoot = boot('https://viatestprep.test/?inquiry=C1&source=Facebook', {}, async (url) => {
      if (String(url).includes('/api/crm/inquiry-info')) {
        return { ok: true, status: 200, json: async () => ({ ok: true, consultancy: { id: 'C1', name: 'Himalaya <script>IELTS</script>' } }) };
      }
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    });
    await sleep(160);
    ok(!inqBoot.d.getElementById('view-public-inquiry').classList.contains('hidden'), '?inquiry= opens standalone public inquiry view');
    ok(inqBoot.d.getElementById('pubInqSource').value === 'Facebook', '?source=Facebook pre-selects inquiry source');
    ok(inqBoot.d.querySelectorAll('#pubInquiryConsultancyName script').length === 0, 'Consultancy name in inquiry view is rendered via textContent (XSS-safe)');
    inqBoot.dom.window.close();

    // 8b. ?parent=<token>
    const parBoot = boot('https://viatestprep.test/?parent=tok12345678901234567890', {}, async (url) => {
      if (String(url).includes('/api/crm/parent-report')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            ok: true,
            report: {
              consultancyName: 'Himalaya IELTS',
              studentName: 'Aarav Shrestha',
              studentId: 'VTP-0001',
              targetBand: 7.5,
              stage: 'Exam Ready',
              scores: [
                { test: 'Mock 1', module: 'reading', date: '2026-10-01', band: 6.5 },
                { test: 'Mock 2', module: 'writing', date: '2026-10-10', band: 7.5 },
              ],
              attendance: { total: 10, present: 9, late: 0, absent: 1 },
              expiresAt: '2099-01-01T00:00:00Z',
            },
          }),
        };
      }
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    });
    await sleep(180);
    ok(!parBoot.d.getElementById('view-parent-report').classList.contains('hidden'), '?parent= opens standalone parent progress report');
    ok(parBoot.d.getElementById('parentReportContainer').textContent.includes('90%') &&
      parBoot.d.querySelectorAll('#parentReportContainer svg polyline').length === 1,
      'Parent report displays 90% attendance and band trend SVG');
    parBoot.dom.window.close();

    // 8c. Consultancy CRM Phase 3 dashboard QR, Batches, Installments, CSV Preview, Role UI gating
    const crmBoot = boot('https://viatestprep.test/', {
      viatestprep_unlocked: 'true',
      viatestprep_user_role: 'consultancy',
      viatestprep_consultancy_id: 'C1',
      viatestprep_consultancy_name: 'Himalaya IELTS',
      viatestprep_consultancy_plan: 'Growth',
      viatestprep_consultancy_expires_at: '2099-01-01T00:00:00Z',
      viatestprep_students: JSON.stringify([
        { id: 'S1', studentId: 'VTP-0001', name: 'Aarav', email: 'aarav@c1.test', phone: '9841398745', target: 7.5, status: 'Active', stage: 'Inquiry', inquirySource: 'Facebook', mockHistory: [], activityLog: [] },
      ]),
    });
    await sleep(180);

    ok(crmBoot.d.querySelectorAll('#view-consultancy aside .crm-nav-btn').length === 5, 'Sidebar still preserves exact 5 CRM nav buttons');
    ok(crmBoot.d.querySelectorAll('#crmInquiryQrBox svg rect').length > 20, 'Dashboard renders offline SVG QR code for public inquiry form');
    ok(crmBoot.d.getElementById('crm-dash-sources').textContent.includes('Facebook'), 'Dashboard displays Lead Sources breakdown');

    // Batches + Attendance + Broadcast
    crmBoot.w.switchCRMTab('crm');
    crmBoot.w.setCRMViewMode('batches');
    crmBoot.d.getElementById('newBatchName').value = 'Morning 7AM';
    await crmBoot.w.createNewBatch({ preventDefault() {} });
    ok(crmBoot.d.getElementById('crmBatchList').textContent.includes('Morning 7AM'), 'New batch appears in Batches list');
    crmBoot.d.getElementById('batchAssignStudentSelect').value = 'S1';
    await crmBoot.w.assignStudentToSelectedBatch();
    crmBoot.w.markAllBatchAttendance('present');
    await crmBoot.w.saveBatchAttendance();
    crmBoot.w.announceToBatchWhatsApp();
    ok(!crmBoot.d.getElementById('crm-bulk-whatsapp-modal').classList.contains('hidden') &&
      crmBoot.d.getElementById('bulkWhatsAppList').innerHTML.includes('wa.me/9779841398745'),
      'Batch WhatsApp broadcast builds +977 wa.me links for batch students');
    crmBoot.w.closeBulkWhatsAppModal();

    // Installments & WhatsApp Reminder Templates
    crmBoot.w.switchCRMTab('billing');
    crmBoot.w.switchFinSubTab('installments');
    crmBoot.d.getElementById('instStudentSelect').value = 'S1';
    crmBoot.d.getElementById('instAmount').value = '9500';
    crmBoot.d.getElementById('instDueDate').value = '2020-01-01'; // overdue
    await crmBoot.w.createInstallment({ preventDefault() {} });
    ok(crmBoot.d.getElementById('crmInstallmentsList').textContent.includes('Rs. 9,500') &&
      crmBoot.d.getElementById('b-overdue-tab-badge').textContent.trim() === '1',
      'Overdue installment updates badge count and list');
    crmBoot.w.selectWaReminderTemplate('exam');
    ok(crmBoot.d.getElementById('waTemplateSendLink').href.includes('https://wa.me/9779841398745'),
      'WhatsApp reminder template builds +977 wa.me link');

    // CSV preview & phone dedupe
    crmBoot.w.previewCsvText([
      'Name,Email,Phone,Target,Stage,Source',
      'Dup Phone,newmail@c1.test,+977 9841398745,7.0,Enrolled,Walk-in',
      'Sita Rai,sita@c1.test,9808112233,7.5,Inquiry,Instagram',
      'Broken Email,bad-email,9811111111,6.5,Inquiry,Facebook',
    ].join('\n'));
    ok(!crmBoot.d.getElementById('crm-csv-import-modal').classList.contains('hidden'), 'CSV preview modal opens');
    ok(crmBoot.d.getElementById('csvPreviewTableBody').textContent.includes('Duplicate phone') &&
      crmBoot.d.getElementById('csvPreviewTableBody').textContent.includes('Sita Rai') &&
      crmBoot.d.getElementById('csvPreviewTableBody').textContent.includes('Invalid name/email'),
      'CSV preview flags duplicate Nepal phone, invalid email, and ready rows');
    await crmBoot.w.confirmCSVImport();
    const afterCsv = JSON.parse(crmBoot.w.localStorage.getItem('viatestprep_students'));
    ok(afterCsv.some(s => s.email === 'sita@c1.test') && !afterCsv.some(s => s.email === 'newmail@c1.test'),
      'Confirm CSV import adds only ready deduplicated students');

    // UI RBAC gating for Teacher vs Accountant
    crmBoot.w.localStorage.setItem('viatestprep_staff_role', 'teacher');
    crmBoot.w.applyCRMStaffPermissions();
    ok(crmBoot.d.getElementById('c-tab-billing').classList.contains('hidden') &&
      crmBoot.d.getElementById('crmTeamBtn').classList.contains('hidden') &&
      crmBoot.d.getElementById('crmImportCsvLabel').classList.contains('hidden'),
      'Teacher UI hides Fees tab, Team button, and CSV import');

    crmBoot.w.localStorage.setItem('viatestprep_staff_role', 'accountant');
    crmBoot.w.applyCRMStaffPermissions();
    ok(!crmBoot.d.getElementById('c-tab-billing').classList.contains('hidden') &&
      crmBoot.d.getElementById('crmViewBatchesBtn').classList.contains('hidden'),
      'Accountant UI keeps Fees visible and hides Batches');

    ok(crmBoot.errors.length === 0, 'Zero JS errors during Phase 3 JSDOM flows');
    crmBoot.dom.window.close();
  }

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(2); });
