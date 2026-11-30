# Walkthrough & Security Summary

## Security Summary

The critical security risks identified in the pre-CRM audit have been remediated across the serverless API, frontend CRM/student views, and database Row Level Security policies:

1. **Answer-Key Endpoint Authentication (`api/test-answers.js`)**:
   - **Fix**: Enforced `canActAsStudent(getCaller(req), studentId)` unconditionally for all non-owner requests, before any `adminConfigured` / Supabase lookup branch. Previously, setting `SUPABASE_SERVICE_ROLE_KEY` skipped the session-token check and accepted a bare `studentId` query parameter.
   - **Protection**: Requests lacking a valid signed student `X-Session-Token` (matching the requested `studentId`) or valid `X-Owner-Key` now fail closed with HTTP `401`.

2. **Stored HTML/Script Injection Escaping (`index.html`)**:
   - **Fix**: Applied `escapeHtml(...)` to all user- and database-sourced fields rendered into HTML across `renderCRMErrorReports()`, `renderCRMWritingPracticeView()`, and `renderStudentWritingPractice()`. Replaced inline interpolated ID strings inside `onclick` attributes with `data-*` attributes read via `this.dataset` (`data-report-id`, `data-note-for`, `data-sub-id`, `data-override-for`, `data-notes-for`, `data-report-label`).
   - **Fix (Tenant Filter)**: Added `filterReportsForConsultancy()` so owner sessions (`__owner__`) see all reports and consultancy sessions match both `consultancyId` and `'default_consultancy'`/`'default'`.

3. **Supabase Row Level Security Hardening (`security-rls.sql`)**:
   - **Fix**: Enabled Row Level Security (default deny for anonymous/client roles; accessed strictly via `service_role` endpoints) on `error_reports` and `system_notifications`. Updated `speaking_grades` SELECT/ALL policy so self-serve authenticated students (`auth_user_id = auth.uid()`) can also read their own speaking records safely alongside owning consultancies.

## PoC Verification

The remediated issues were verified with isolated unit, integration, and DOM execution tests (`cd tests && npm test`):

- **Answer-Key Auth Bypass (`tests/server-auth.test.js` — Section I)**:
  - Bare `studentId=S1` without `X-Session-Token` returns `401` and no `answers`.
  - Cross-student token (`S2` requesting `S1`) and `consultancy` token (`C1`) both return `401`.
  - Valid `S1` student session token and `X-Owner-Key` both return `200` with answer keys.
- **Stored XSS & Owner-Only Gating (`tests/crm-phase1.test.js`)**:
  - Injecting `<img src=x onerror="window.__xssFired=true">` and quote-breakout IDs into `viatestprep_error_reports` and `viatestprep_writing_submissions` and rendering both CRM feeds produces `0` injected `<img>` nodes, renders escaped literal text (`&lt;img src=x`), and never executes `window.__xssFired`.
  - Confirmed `crmSeedDemoBtn`, `crmDevPushCard`, and `crmHeaderDevBtn` remain `.hidden` for regular consultancy logins and are only revealed for `__owner__`.
- **Serverless Function Budget (`tests/api-checks.test.js`)**:
  - Verified `11 of 12` Vercel Hobby serverless functions in `api/` (`<= 12` limit preserved).

## CRM Phase 1 (Clean-up + Clarity)

- Consolidated main consultancy sidebar navigation into 5 focused sections: **Dashboard**, **Students**, **Fees**, **Teaching tools**, and **Reports** (responsive mobile strip with `44px` touch targets).
- Merged **Essay 7+ Review**, **Live Speaking Grader**, **Material Vault**, and **Mock Test Center** into **Teaching tools** (`#crm-tools-view`) with an accessible segmented sub-nav (`switchCRMTool()`) while preserving `switchCRMTab('writing' | 'grader' | 'vault' | 'mocks')` compatibility.
- Added `#crm-dashboard-view` with seat capacity indicator, 5 clickable KPI cards, pipeline stage progress bars, and Today/Overdue follow-up quick cards.
- Standardized `--vtp-*` card borders/spacing, `tabular-nums`, colored stage pills, single-CTA empty states, and loading skeletons (`vtp-skeleton`) for roster sync, writing feed sync, and QR approvals.
