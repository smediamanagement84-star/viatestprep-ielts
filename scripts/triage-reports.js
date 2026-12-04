#!/usr/bin/env node
/**
 * ViATestPrep Automated Error Report Triage & Resolution CLI
 *
 * Usage:
 *   node scripts/triage-reports.js
 *   node scripts/triage-reports.js --resolve rep_12345 --note "Fixed Q14 answer key in commit abc123"
 *   node scripts/triage-reports.js --in-progress rep_12345 --note "Investigating audio track"
 */

const fs = require('fs');
const path = require('path');

function loadEnvLocal() {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const idx = line.indexOf('=');
    if (idx > 0 && !line.startsWith('#')) {
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim().replace(/^"|"$/g, '');
      if (k && v && !process.env[k]) process.env[k] = v;
    }
  }
}

loadEnvLocal();

const { restRequest, hasServiceRoleKey } = require('../api/_lib/supabaseAdmin');
const { syncNotificationForReport, makeAuditEntry } = require('../api/_lib/reportTriage');

const SEVERITY_RANK = { critical: 4, high: 3, medium: 2, low: 1 };

function loadTestInventory() {
  const root = path.join(__dirname, '..');
  const testIds = new Set();
  const answerTestIds = new Set();
  try {
    const td = fs.readFileSync(path.join(root, 'test-data.js'), 'utf8');
    for (const m of td.matchAll(/id\s*:\s*['"]([a-zA-Z0-9_-]+)['"]/g)) testIds.add(m[1].toLowerCase());
  } catch (e) {}
  try {
    const utd = fs.readFileSync(path.join(root, 'unique-test-data.js'), 'utf8');
    for (const m of utd.matchAll(/id\s*:\s*['"]([a-zA-Z0-9_-]+)['"]/g)) testIds.add(m[1].toLowerCase());
  } catch (e) {}
  try {
    const ans = require('../api/_lib/testAnswers');
    const keys = ans && typeof ans === 'object' ? Object.keys(ans) : [];
    keys.forEach((k) => answerTestIds.add(String(k).toLowerCase()));
  } catch (e) {}
  return { testIds, answerTestIds };
}

function parseArgs(argv) {
  const args = { resolveId: null, inProgressId: null, note: '' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--resolve' && argv[i + 1]) args.resolveId = argv[++i];
    else if (argv[i] === '--in-progress' && argv[i + 1]) args.inProgressId = argv[++i];
    else if (argv[i] === '--note' && argv[i + 1]) args.note = argv[++i];
  }
  return args;
}

async function updateReport(reportId, nextWorkflow, note) {
  const rows = await restRequest('error_reports', {
    method: 'GET',
    query: `?id=eq.${encodeURIComponent(reportId)}&limit=1`,
  });
  const existing = rows && rows[0];
  if (!existing) {
    console.error(`Report ${reportId} not found.`);
    process.exit(1);
  }
  const nowIso = new Date().toISOString();
  const audit = Array.isArray(existing.audit_log) ? existing.audit_log.slice() : [];
  audit.push(makeAuditEntry('cli:triage-reports', `status_${nextWorkflow}`, { resolutionNote: note || '' }));

  const body = {
    status: nextWorkflow === 'resolved' ? 'resolved' : nextWorkflow,
    workflow_status: nextWorkflow,
    resolution_note: note || existing.resolution_note || '',
    updated_at: nowIso,
    audit_log: audit,
  };
  if (nextWorkflow === 'resolved') {
    body.resolved_at = nowIso;
    body.resolved_by = 'cli:triage-reports';
  }
  await restRequest('error_reports', {
    method: 'PATCH',
    query: `?id=eq.${encodeURIComponent(reportId)}`,
    body,
  });
  if (nextWorkflow === 'resolved') {
    await syncNotificationForReport(reportId, 'READ');
  }
  console.log(`Updated ${reportId} -> ${nextWorkflow}${note ? ` (${note})` : ''}`);
}

async function main() {
  if (!hasServiceRoleKey()) {
    console.error('Error: SUPABASE_SERVICE_ROLE_KEY is not set in environment or .env.local.');
    process.exit(1);
  }

  const args = parseArgs(process.argv.slice(2));
  if (args.resolveId) {
    await updateReport(args.resolveId, 'resolved', args.note);
    return;
  }
  if (args.inProgressId) {
    await updateReport(args.inProgressId, 'in_progress', args.note);
    return;
  }

  const rows = await restRequest('error_reports', {
    method: 'GET',
    query: '?duplicate_of=is.null&status=in.(open,triaged,in_progress)&order=created_at.desc',
  });
  const reports = (rows || []).slice().sort((a, b) => {
    const sDiff = (SEVERITY_RANK[b.severity || 'medium'] || 2) - (SEVERITY_RANK[a.severity || 'medium'] || 2);
    if (sDiff !== 0) return sDiff;
    const cDiff = Number(b.report_count || 1) - Number(a.report_count || 1);
    if (cDiff !== 0) return cDiff;
    return new Date(b.created_at) - new Date(a.created_at);
  });

  console.log('===============================================================');
  console.log(' ViATestPrep Automated Error Report Triage Checklist');
  console.log('===============================================================');
  console.log(`Active primary reports: ${reports.length}\n`);

  if (!reports.length) {
    console.log('All clear! No open or in-progress error reports.');
    return;
  }

  const { testIds, answerTestIds } = loadTestInventory();

  for (const r of reports) {
    const sev = String(r.severity || 'medium').toUpperCase();
    const count = Number(r.report_count || 1);
    const wf = r.workflow_status || r.status || 'open';
    const labelSlug = String(r.label || '').toLowerCase();
    const matchedTest = Array.from(testIds).find((id) => labelSlug.includes(id));
    const hasAnswerKey = matchedTest ? answerTestIds.has(matchedTest) : false;

    console.log(`[${sev}] (x${count}) ${r.id}  [${wf}]`);
    console.log(`  Section/Label : ${r.section} :: ${r.label}`);
    console.log(`  Type / Ref    : ${r.error_type} | Ref: ${r.question_ref || 'N/A'}`);
    console.log(`  Description   : ${r.description}`);
    console.log(`  Cross-check   : testBank=${matchedTest || 'unmatched'} | answerKey=${hasAnswerKey ? 'present' : 'n/a'}`);
    console.log(`  Fix command   : node scripts/triage-reports.js --resolve ${r.id} --note "Fixed ..."\n`);
  }
}

main().catch((err) => {
  console.error('triage-reports failed:', err.message || err);
  process.exit(1);
});
