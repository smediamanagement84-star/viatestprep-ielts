// Regression & Phase 1 UI checks for Consultancy CRM + Stored XSS escaping.
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

let pass = 0, fail = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  PASS  ' + label); }
  else { fail++; console.log('  FAIL  ' + label); }
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function boot(storage = {}) {
  const vc = new VirtualConsole();
  const errors = [];
  vc.on('jsdomError', (e) => { if (!/Not implemented/.test(e.message)) errors.push(e.message); });
  const dom = new JSDOM(html, {
    url: 'https://viatestprep.test/',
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
      w.supabase = {
        createClient: () => ({
          auth: {
            onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
            getSession: async () => ({ data: { session: null } }),
          },
          from: () => ({ select: () => ({ eq: async () => ({ data: [], error: null }) }) }),
        }),
      };
      w.fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, reports: [], submissions: [], orders: [], notifications: [] }) });
    },
  });
  return { dom, w: dom.window, d: dom.window.document, errors };
}

(async () => {
  console.log('1. Phase 1 navigation & merged Teaching Tools');
  {
    const t = boot({
      viatestprep_unlocked: 'true',
      viatestprep_user_role: 'consultancy',
      viatestprep_consultancy_id: 'C1',
      viatestprep_consultancy_name: 'Himalaya IELTS',
      viatestprep_consultancy_plan: 'Growth',
      viatestprep_consultancy_expires_at: '2099-01-01T00:00:00Z',
    });
    await sleep(150);

    const navIds = ['c-tab-dashboard', 'c-tab-crm', 'c-tab-billing', 'c-tab-tools', 'c-tab-reports'];
    ok(navIds.every(id => !!t.d.getElementById(id)), 'all 5 main CRM nav tabs exist');
    ok(t.d.querySelectorAll('#view-consultancy aside .crm-nav-btn').length === 5, 'sidebar contains exactly 5 nav buttons');
    ok(!t.d.getElementById('crm-dashboard-view').classList.contains('hidden'), 'Dashboard tab is shown by default');

    t.w.switchCRMTab('grader');
    ok(!t.d.getElementById('crm-tools-view').classList.contains('hidden') && !t.d.getElementById('crm-grader-view').classList.contains('hidden'),
      'switchCRMTab("grader") opens Teaching tools -> Speaking Grader');
    ok(t.d.getElementById('c-tab-tools').classList.contains('active-tab'), 'Teaching tools nav tab is marked active');

    t.w.switchCRMTool('vault');
    ok(!t.d.getElementById('crm-vault-view').classList.contains('hidden') && t.d.getElementById('crm-grader-view').classList.contains('hidden'),
      'switchCRMTool("vault") toggles sub-panel cleanly inside Teaching tools');

    t.w.switchCRMTab('crm');
    ok(!t.d.getElementById('crm-crm-view').classList.contains('hidden'), 'Students view opens on switchCRMTab("crm")');
    t.dom.window.close();
  }

  console.log('2. Owner-only gating (Seed Demo Students, Dev Push Card, Header Dev Alerts)');
  {
    const nonOwner = boot({
      viatestprep_unlocked: 'true',
      viatestprep_user_role: 'consultancy',
      viatestprep_consultancy_id: 'C1',
      viatestprep_consultancy_expires_at: '2099-01-01T00:00:00Z',
    });
    await sleep(150);
    ok(nonOwner.d.getElementById('crmSeedDemoBtn').classList.contains('hidden'), 'Seed Demo Students hidden for non-owner consultancy');
    ok(nonOwner.d.getElementById('crmDevPushCard').classList.contains('hidden'), 'Developer Instant Push Notifications card hidden for non-owner consultancy');
    ok(nonOwner.d.getElementById('crmHeaderDevBtn').classList.contains('hidden'), 'Header Dev Alerts button hidden for non-owner consultancy');
    nonOwner.w.loadCRMDemoData();
    ok(nonOwner.d.querySelectorAll('#crmTableBody tr').length === 0, 'loadCRMDemoData refused for non-owner');
    nonOwner.dom.window.close();

    const owner = boot({
      viatestprep_unlocked: 'true',
      viatestprep_user_role: 'consultancy',
      viatestprep_consultancy_id: '__owner__',
      viatestprep_owner_key: 'owner-key',
      viatestprep_consultancy_plan: 'Developer Bypass',
    });
    await sleep(150);
    ok(!owner.d.getElementById('crmSeedDemoBtn').classList.contains('hidden'), 'Seed Demo Students visible for __owner__');
    ok(!owner.d.getElementById('crmDevPushCard').classList.contains('hidden'), 'Developer Instant Push Notifications card visible for __owner__');
    ok(!owner.d.getElementById('crmHeaderDevBtn').classList.contains('hidden'), 'Header Dev Alerts button visible for __owner__');
    owner.dom.window.close();
  }

  console.log('3. Stored XSS escaping across Reports & Writing views');
  {
    const payload = '<img src=x onerror="window.__xssFired=true">';
    const t = boot({
      viatestprep_unlocked: 'true',
      viatestprep_user_role: 'consultancy',
      viatestprep_consultancy_id: '__owner__',
      viatestprep_error_reports: JSON.stringify([{
        id: 'rpt-1" onclick="window.__xssFired=true',
        studentId: 'S1',
        studentName: payload,
        consultancyId: 'default_consultancy',
        section: payload,
        label: payload,
        errorType: payload,
        description: payload,
        questionRef: payload,
        status: 'open',
        submittedAt: '2026-10-01T00:00:00Z',
      }]),
      viatestprep_writing_submissions: JSON.stringify([{
        id: 'sub-1" onclick="window.__xssFired=true',
        studentId: 'S1',
        studentName: payload,
        consultancyId: 'C1',
        promptId: 1,
        promptText: payload,
        essayText: payload,
        evaluation: { overallBand: 7.0, scores: { tr: 7, cc: 7, lr: 7, gra: 7 } },
        teacherNotes: '"><img src=x onerror="window.__xssFired=true">',
        teacherBandOverride: null,
        submittedAt: '2026-10-01T00:00:00Z',
      }]),
    });
    await sleep(150);
    t.w.switchCRMTab('reports');
    t.w.switchCRMTab('writing');
    const feedHtml = t.d.getElementById('crmErrorReportsFeed').innerHTML + t.d.getElementById('crmWritingSubmissionsFeed').innerHTML;
    ok(t.d.querySelectorAll('#crmErrorReportsFeed img, #crmWritingSubmissionsFeed img').length === 0, 'no raw injected <img> elements created in CRM feeds');
    ok(feedHtml.includes('&lt;img src=x'), 'injected payload rendered safely as escaped text');
    ok(!t.w.__xssFired, 'XSS flag never executed');
    t.dom.window.close();
  }

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(2); });
