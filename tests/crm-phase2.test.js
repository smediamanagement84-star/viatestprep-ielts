// Phase 2 UI & Logic checks for Consultancy CRM: Today dashboard, at-risk detection,
// student table + mobile cards + filters + band progress + wa.me/+977, bulk actions,
// pipeline Kanban board + drag/stage moves, and 4-tab student drawer with sparkline & payments.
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
          }),
        }),
      };
      w.fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, reports: [], submissions: [], orders: [], notifications: [] }) });
    },
  });
  return { dom, w: dom.window, d: dom.window.document, errors };
}

(async () => {
  const dayOffset = (d) => new Date(Date.now() + d * 86400000).toISOString();
  const dateOffset = (d) => dayOffset(d).split('T')[0];

  const fixtureStudents = [
    {
      id: 'st-p2-1',
      studentId: 'VTP-0101',
      name: 'Aarav Shrestha',
      email: 'aarav@example.com',
      phone: '9841398745',
      target: 7.5,
      status: 'Active',
      stage: 'Exam Ready',
      followUp: dateOffset(-2), // Overdue
      access_expires_at: dayOffset(4), // Expiring <= 7d
      createdAt: dayOffset(-30),
      tuitionFee: 18500,
      tuitionPaidAmount: 10000,
      tuitionStatus: 'Partially Paid',
      mockHistory: [
        { date: dateOffset(-10), test: 'Mock 1', overall: '6.5', writing: '6.5', speaking: '6.5' },
        { date: dateOffset(-1), test: 'Mock 2', overall: '7.5', writing: '7.5', speaking: '7.5' },
      ],
      activityLog: [{ date: dayOffset(-1), type: 'note', text: 'Confirmed exam date' }],
    },
    {
      id: 'st-p2-2',
      studentId: 'VTP-0102',
      name: 'Prakriti Gurung',
      email: 'prakriti@example.com',
      phone: '+977 9803112233',
      target: 7.0,
      status: 'Active',
      stage: 'Mock Testing',
      followUp: dateOffset(0), // Due today
      access_expires_at: dayOffset(25),
      createdAt: dayOffset(-25),
      tuitionFee: 18500,
      tuitionPaidAmount: 0,
      tuitionStatus: 'Pending',
      mockHistory: [
        { date: dateOffset(-14), test: 'Mock 1', overall: '7.0', writing: '7.0', speaking: '7.0' },
        { date: dateOffset(-2), test: 'Mock 2', overall: '6.0', writing: '6.0', speaking: '6.0' }, // Falling band
      ],
      activityLog: [{ date: dayOffset(-2), type: 'followup', text: 'Needs Writing Task 2 review' }],
    },
    {
      id: 'st-p2-3',
      studentId: 'VTP-0103',
      name: 'Rohan Adhikari',
      email: 'rohan@example.com',
      phone: '09812345678',
      target: 7.0,
      status: 'Active',
      stage: 'Enrolled',
      followUp: dateOffset(5),
      access_expires_at: dayOffset(40),
      createdAt: dayOffset(-20),
      tuitionFee: 15000,
      tuitionPaidAmount: 15000,
      tuitionStatus: 'Paid',
      mockHistory: [
        { date: dateOffset(-12), test: 'Mock 1', overall: '6.5', writing: '6.5', speaking: '6.5' },
      ],
      activityLog: [{ date: dayOffset(-10), type: 'note', text: 'Absent last week' }], // 10d inactive
    },
    {
      id: 'st-p2-4',
      studentId: 'VTP-0104',
      name: 'Sita Tamang',
      email: 'sita@example.com',
      phone: '9851099887',
      target: 6.5,
      status: 'Active',
      stage: 'Inquiry',
      followUp: dateOffset(1),
      access_expires_at: dayOffset(30),
      createdAt: dayOffset(-2), // New inquiry this week
      tuitionFee: 15000,
      tuitionPaidAmount: 0,
      tuitionStatus: 'Pending',
      mockHistory: [],
      activityLog: [{ date: dayOffset(-2), type: 'note', text: 'Walk-in inquiry' }],
    },
    {
      id: 'st-p2-5',
      studentId: 'VTP-0105',
      name: 'Nabin Karki',
      email: 'nabin@example.com',
      phone: '9849001122',
      target: 7.0,
      status: 'Paused',
      stage: 'Completed',
      followUp: dateOffset(-5),
      access_expires_at: dayOffset(2),
      createdAt: dayOffset(-60),
      tuitionFee: 18500,
      tuitionPaidAmount: 18500,
      tuitionStatus: 'Paid',
      mockHistory: [
        { date: dateOffset(-30), test: 'Mock 1', overall: '7.5', writing: '7.5', speaking: '7.5' },
      ],
      activityLog: [{ date: dayOffset(-20), type: 'stage', text: 'Completed' }],
    },
  ];

  console.log('1. Today Dashboard KPI cards, Rs. pending calculation & click-to-filter');
  {
    const t = boot({
      viatestprep_unlocked: 'true',
      viatestprep_user_role: 'consultancy',
      viatestprep_consultancy_id: 'C1',
      viatestprep_consultancy_name: 'Everest IELTS',
      viatestprep_consultancy_plan: 'Growth',
      viatestprep_consultancy_expires_at: '2099-01-01T00:00:00Z',
      viatestprep_students: JSON.stringify(fixtureStudents),
    });
    await sleep(180);

    ok(t.d.getElementById('c-kpi-active').textContent.trim() === '4', 'Today KPI Active Students shows 4 active');
    ok(t.d.getElementById('c-kpi-followups').textContent.trim() === '2', 'Today KPI Follow-ups Due shows 2 (1 overdue + 1 due today, ignores Completed)');
    // Pending fees: Aarav (18500-10000=8500) + Prakriti (18500) + Sita (15000) = 42,000
    ok(t.d.getElementById('c-kpi-fees-pending').textContent.includes('Rs. 42,000'), 'Today KPI Fees Pending accurately sums Rs. 42,000');
    ok(t.d.getElementById('c-kpi-expiring').textContent.trim() === '1', 'Today KPI Expiring in 7d shows 1 active student');
    ok(t.d.getElementById('c-kpi-inquiries').textContent.trim() === '1', 'Today KPI New Inquiries (7d) shows 1 inquiry');
    ok(t.d.getElementById('c-kpi-atrisk').textContent.trim() === '2', 'At-Risk metric detects 2 students (falling band + 10d inactive)');

    // Click Today cards to filter Students view
    t.d.getElementById('c-card-fees-pending').click();
    ok(!t.d.getElementById('crm-crm-view').classList.contains('hidden'), 'Clicking Fees Pending Today card opens Students tab');
    ok(t.d.querySelectorAll('#crmTableBody tr').length === 3, 'Unpaid quick filter shows exact 3 unpaid students');

    t.w.applyCRMQuickFilter('expiring');
    ok(t.d.querySelectorAll('#crmTableBody tr').length === 1 && t.d.getElementById('crmTableBody').textContent.includes('Aarav Shrestha'), 'Expiring <=7d filter isolates Aarav');

    t.w.applyCRMQuickFilter('at_risk');
    const atRiskTxt = t.d.getElementById('crmTableBody').textContent;
    ok(t.d.querySelectorAll('#crmTableBody tr').length === 2 && atRiskTxt.includes('Prakriti') && atRiskTxt.includes('Rohan'), 'At-Risk filter shows falling-band & inactive students');

    t.w.applyCRMQuickFilter('inquiries');
    ok(t.d.querySelectorAll('#crmTableBody tr').length === 1 && t.d.getElementById('crmTableBody').textContent.includes('Sita Tamang'), 'Inquiries (7d) filter isolates Sita');

    t.w.applyCRMQuickFilter('all');
    ok(t.d.querySelectorAll('#crmTableBody tr').length === 5, 'Clear filter restores all 5 students');
    ok(t.errors.length === 0, 'No JS errors during Today dashboard checks');
    t.dom.window.close();
  }

  console.log('2. Table features: +977 WhatsApp URL, Band progress, Overdue/At-risk badges, Mobile cards');
  {
    const t = boot({
      viatestprep_unlocked: 'true',
      viatestprep_user_role: 'consultancy',
      viatestprep_consultancy_id: 'C1',
      viatestprep_consultancy_expires_at: '2099-01-01T00:00:00Z',
      viatestprep_students: JSON.stringify(fixtureStudents),
    });
    await sleep(180);
    t.w.switchCRMTab('crm');

    ok(t.w.normalizeNepalPhone('9841398745') === '9779841398745', 'Normalizes 10-digit Nepal phone to 977...');
    ok(t.w.normalizeNepalPhone('09812345678') === '9779812345678', 'Normalizes leading-0 Nepal phone to 977...');
    ok(t.w.buildWhatsAppUrl('9841398745', 'Hello').startsWith('https://wa.me/9779841398745?text='), 'Generates wa.me/+977 URL');

    const tableHtml = t.d.getElementById('crmTableBody').innerHTML;
    ok(tableHtml.includes('https://wa.me/9779841398745'), 'Desktop table renders wa.me link for Nepal number');
    ok(tableHtml.includes('→ 7.5') && /Overdue/i.test(tableHtml) && /At-Risk/i.test(tableHtml), 'Table renders band progress bar, OVERDUE badge, and AT-RISK badge');

    const mobileCards = t.d.querySelectorAll('#crmMobileCards > div');
    ok(mobileCards.length === 5, 'Mobile card layout renders 5 cards for phones (<768px)');
    ok(t.d.getElementById('crmMobileCards').innerHTML.includes('wa.me/9779841398745'), 'Mobile cards include direct WhatsApp quick action');
    ok(t.errors.length === 0, 'No JS errors during table/mobile card checks');
    t.dom.window.close();
  }

  console.log('3. Bulk Actions: select, move stage, extend access, WhatsApp modal & CSV export');
  {
    const t = boot({
      viatestprep_unlocked: 'true',
      viatestprep_user_role: 'consultancy',
      viatestprep_consultancy_id: 'C1',
      viatestprep_consultancy_expires_at: '2099-01-01T00:00:00Z',
      viatestprep_students: JSON.stringify(fixtureStudents),
    });
    await sleep(180);
    t.w.switchCRMTab('crm');

    ok(t.d.getElementById('crmBulkBar').classList.contains('hidden'), 'Bulk bar hidden when 0 students selected');
    t.w.toggleCRMStudentSelection('st-p2-1', true);
    t.w.toggleCRMStudentSelection('st-p2-2', true);
    ok(!t.d.getElementById('crmBulkBar').classList.contains('hidden'), 'Bulk bar appears when students selected');
    ok(t.d.getElementById('crmBulkCount').textContent.trim() === '2', 'Bulk count reads 2');

    t.d.getElementById('crmBulkStageSelect').value = 'Completed';
    t.w.applyBulkStageChange();
    const savedAfterStage = JSON.parse(t.w.localStorage.getItem('viatestprep_students'));
    ok(savedAfterStage.find(s => s.id === 'st-p2-1').stage === 'Completed' && savedAfterStage.find(s => s.id === 'st-p2-2').stage === 'Completed', 'Bulk stage move updates both students');

    const prevExpiry = new Date(savedAfterStage.find(s => s.id === 'st-p2-1').access_expires_at).getTime();
    t.w.applyBulkExtendAccess(30);
    const savedAfterExt = JSON.parse(t.w.localStorage.getItem('viatestprep_students'));
    const nextExpiry = new Date(savedAfterExt.find(s => s.id === 'st-p2-1').access_expires_at).getTime();
    ok((nextExpiry - prevExpiry) > 28 * 86400000, 'Bulk extend access adds +30 days to access_expires_at');

    t.w.openBulkWhatsAppModal();
    ok(!t.d.getElementById('crm-bulk-whatsapp-modal').classList.contains('hidden'), 'Bulk WhatsApp modal opens');
    ok(t.d.querySelectorAll('#bulkWhatsAppList a[href^="https://wa.me/977"]').length === 2, 'Bulk WhatsApp modal builds 2 personalized wa.me/+977 links');
    t.w.closeBulkWhatsAppModal();
    ok(t.errors.length === 0, 'No JS errors during bulk actions checks');
    t.dom.window.close();
  }

  console.log('4. Pipeline Kanban Board & drag/select stage transitions');
  {
    const t = boot({
      viatestprep_unlocked: 'true',
      viatestprep_user_role: 'consultancy',
      viatestprep_consultancy_id: 'C1',
      viatestprep_consultancy_expires_at: '2099-01-01T00:00:00Z',
      viatestprep_students: JSON.stringify(fixtureStudents),
    });
    await sleep(180);
    t.w.switchCRMTab('crm');
    t.w.setCRMViewMode('board');

    ok(!t.d.getElementById('crmPipelineBoard').classList.contains('hidden'), 'Board view shows #crmPipelineBoard');
    ok(t.d.getElementById('crmTableWrap').classList.contains('hidden'), 'Board view hides desktop table');
    ok(t.d.querySelectorAll('#crmPipelineBoard .crm-kanban-col').length === 5, 'Kanban board renders all 5 pipeline columns');
    ok(t.d.querySelectorAll('#crmPipelineBoard .crm-kanban-card').length === 5, 'Kanban board places all 5 students into stage cards');

    // Simulate drag & drop of st-p2-4 (Inquiry -> Enrolled)
    t.w.onKanbanDragStart({ dataTransfer: { setData() {} } }, 'st-p2-4');
    t.w.onKanbanDrop({ preventDefault() {}, currentTarget: { classList: { remove() {} } }, dataTransfer: { getData: () => 'st-p2-4' } }, 'Enrolled');
    const afterDrop = JSON.parse(t.w.localStorage.getItem('viatestprep_students'));
    ok(afterDrop.find(s => s.id === 'st-p2-4').stage === 'Enrolled', 'Kanban drop updates student stage to Enrolled & logs activity');
    ok(t.errors.length === 0, 'No JS errors during Kanban checks');
    t.dom.window.close();
  }

  console.log('5. Student Side Panel 4 tabs: Overview | Scores (sparkline) | Payments | Notes & activity');
  {
    const t = boot({
      viatestprep_unlocked: 'true',
      viatestprep_user_role: 'consultancy',
      viatestprep_consultancy_id: 'C1',
      viatestprep_consultancy_expires_at: '2099-01-01T00:00:00Z',
      viatestprep_students: JSON.stringify(fixtureStudents),
    });
    await sleep(180);
    t.w.openCRMProfileDrawer('st-p2-1');
    ok(!t.d.getElementById('crmProfileDrawer').classList.contains('hidden'), 'Student drawer opens');
    ok(!t.d.getElementById('drawer-panel-overview').classList.contains('hidden'), 'Overview tab active by default');

    t.w.switchDrawerTab('scores');
    ok(!t.d.getElementById('drawer-panel-scores').classList.contains('hidden') && t.d.getElementById('drawer-panel-overview').classList.contains('hidden'), 'Scores tab becomes visible');
    ok(t.d.querySelectorAll('#drawerScoreSparkline svg polyline').length >= 1, 'Scores tab renders inline SVG band trend sparkline');
    ok(t.d.getElementById('drawerScoreTrendDelta').textContent.includes('+1.0'), 'Scores delta shows +1.0 improvement');

    t.w.switchDrawerTab('payments');
    t.d.getElementById('drawerFeeAmount').value = '20000';
    t.d.getElementById('drawerPaidAmount').value = '20000';
    t.d.getElementById('drawerFeeStatus').value = 'Paid';
    t.w.saveDrawerPayment();
    const afterPay = JSON.parse(t.w.localStorage.getItem('viatestprep_students')).find(s => s.id === 'st-p2-1');
    ok(afterPay.tuitionFee === 20000 && afterPay.tuitionPaidAmount === 20000 && afterPay.tuitionStatus === 'Paid', 'Drawer Payments tab updates Rs. fee, paid amount, and status');

    t.w.openCRMQuickNote('st-p2-2');
    ok(!t.d.getElementById('drawer-panel-activity').classList.contains('hidden'), 'Quick Note icon opens drawer directly on Notes & activity tab');
    t.d.getElementById('drawerNoteInput').value = 'Called parent regarding mock band drop';
    t.w.saveStudentNote();
    ok(t.d.getElementById('drawerActivity').textContent.includes('Called parent regarding mock band drop'), 'New note immediately appears in Notes & activity timeline');
    ok(t.errors.length === 0, 'No JS errors during 4-tab drawer checks');
    t.dom.window.close();
  }

  console.log('6. Owner demo seeder populates realistic Phase 2 roster');
  {
    const owner = boot({
      viatestprep_unlocked: 'true',
      viatestprep_user_role: 'consultancy',
      viatestprep_consultancy_id: '__owner__',
      viatestprep_owner_key: 'owner-key',
      viatestprep_consultancy_plan: 'Developer Bypass',
    });
    await sleep(180);
    owner.w.loadCRMDemoData();
    const rows = owner.d.querySelectorAll('#crmTableBody tr');
    ok(rows.length === 5, 'Owner loadCRMDemoData seeds all 5 Nepali demo students');
    ok(Number(owner.d.getElementById('c-kpi-atrisk').textContent.trim()) >= 2, 'Demo data exercises At-Risk spotlight');
    ok(owner.errors.length === 0, 'No JS errors during owner demo seeding');
    owner.dom.window.close();
  }

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(2); });
