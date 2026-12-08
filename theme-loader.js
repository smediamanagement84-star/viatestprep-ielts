/**
 * ViATestPrep — Universal Theme Loader (Slate & Academic Cobalt)
 * --------------------------------------------------------------
 * Syncs all resource, lesson, UKVI, and PTE sub-pages with the main app's
 * saved theme preference (`viatestprep_theme`: 'light' | 'dark') using a
 * single unified Slate & Academic Cobalt palette.
 *
 * Semantic colors (emerald = correct, rose = wrong, amber = warning) and
 * reading passage highlighter markers (.marker-yellow, etc.) are preserved.
 *
 * © 2026 ViATestPrep. All Rights Reserved.
 */

(function () {
  'use strict';

  function resolveTheme() {
    try {
      var saved = localStorage.getItem('viatestprep_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    return 'light';
  }

  function applySubpageTheme(theme) {
    var next = theme === 'dark' ? 'dark' : 'light';
    var root = document.documentElement;
    root.setAttribute('data-vtp-theme', next);
    root.classList.toggle('dark', next === 'dark');
    root.classList.toggle('light', next === 'light');
    try {
      localStorage.setItem('viatestprep_theme', next);
    } catch (e) {}
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', next === 'dark' ? '#0B0F19' : '#F4F6F9');
    }
  }

  // ---- 1. Instant Theme Application (no flash) ----
  applySubpageTheme(resolveTheme());

  // Keep open sub-pages synced if user toggles theme in another tab
  window.addEventListener('storage', function (ev) {
    if (ev.key === 'viatestprep_theme' && (ev.newValue === 'dark' || ev.newValue === 'light')) {
      applySubpageTheme(ev.newValue);
    }
  });

  // Expose helper so any sub-page button can toggle cleanly
  window.applyVtpTheme = applySubpageTheme;
  window.toggleVtpTheme = function () {
    var cur = document.documentElement.getAttribute('data-vtp-theme') === 'dark' ? 'dark' : 'light';
    applySubpageTheme(cur === 'dark' ? 'light' : 'dark');
  };

  // ---- 2. Inject Unified Slate & Academic Cobalt Stylesheet ----
  var styleEl = document.createElement('style');
  styleEl.id = 'vtp-unified-theme-overrides';
  styleEl.textContent = `
    /* ============================================================
       LIGHT MODE — PAPER SLATE & ACADEMIC COBALT
       ============================================================ */
    :root,
    html.light,
    html[data-vtp-theme="light"] {
      --vtp-bg: #F4F6F9;
      --vtp-surface: #FFFFFF;
      --vtp-surface-subtle: #F8FAFC;
      --vtp-ink: #0F172A;
      --vtp-ink-soft: #475569;
      --vtp-ink-muted: #64748B;
      --vtp-border: #E2E8F0;
      --vtp-accent: #2563EB;
      --vtp-accent-hover: #1D4ED8;
      --vtp-accent-text: #1D4ED8;
      --vtp-accent-soft: #EFF6FF;
      --vtp-accent-border: #BFDBFE;
      /* Map common lesson variables without breaking semantic --green / --terra */
      --paper: #FFFFFF !important;
      --page-bg: #F4F6F9 !important;
      --ink: #0F172A !important;
      --soft: #475569 !important;
      --line: #E2E8F0 !important;
      --accent: #2563EB !important;
      --gold: #2563EB !important;
      --blue: #2563EB !important;
      --green: #059669;
      --terra: #E11D48;
    }

    /* ============================================================
       DARK MODE — MIDNIGHT SLATE & ACADEMIC COBALT
       ============================================================ */
    html.dark,
    html[data-vtp-theme="dark"] {
      --vtp-bg: #0B0F19;
      --vtp-surface: #111827;
      --vtp-surface-subtle: #0E1422;
      --vtp-ink: #F1F5F9;
      --vtp-ink-soft: #CBD5E1;
      --vtp-ink-muted: #94A3B8;
      --vtp-border: rgba(148, 163, 184, 0.16);
      --vtp-accent: #3B82F6;
      --vtp-accent-hover: #2563EB;
      --vtp-accent-text: #60A5FA;
      --vtp-accent-soft: rgba(59, 130, 246, 0.14);
      --vtp-accent-border: rgba(96, 165, 250, 0.32);
      --paper: #111827 !important;
      --page-bg: #0B0F19 !important;
      --ink: #F1F5F9 !important;
      --soft: #CBD5E1 !important;
      --line: rgba(148, 163, 184, 0.16) !important;
      --accent: #3B82F6 !important;
      --gold: #3B82F6 !important;
      --blue: #60A5FA !important;
      --green: #34D399;
      --terra: #FB7185;
    }

    /* ---- Base Canvas ---- */
    html,
    body {
      background: var(--vtp-bg) !important;
      color: var(--vtp-ink) !important;
    }

    /* ---- Focus Ring ---- */
    button:focus-visible,
    a:focus-visible,
    input:focus-visible,
    select:focus-visible,
    textarea:focus-visible {
      outline: 2px solid var(--vtp-accent) !important;
      outline-offset: 2px !important;
    }

    /* ---- Header & Footer ---- */
    html header,
    html header[class*="bg-black"],
    html header.bg-black\\/40,
    html .site-header,
    html .topbar {
      background: var(--vtp-surface) !important;
      border-bottom: 1px solid var(--vtp-border) !important;
      color: var(--vtp-ink) !important;
    }
    html header h1,
    html header h2,
    html header span,
    html header a,
    html header div {
      color: var(--vtp-ink) !important;
    }
    html header a[class*="bg-white"],
    html header div[class*="bg-white"],
    html header button[class*="bg-white"] {
      background: var(--vtp-accent-soft) !important;
      border: 1px solid var(--vtp-accent-border) !important;
      color: var(--vtp-accent-text) !important;
    }
    html header a[class*="bg-white"]:hover,
    html header button[class*="bg-white"]:hover {
      background: var(--vtp-accent) !important;
      border-color: var(--vtp-accent) !important;
      color: #FFFFFF !important;
    }
    html header span[class*="text-purple-400"] {
      color: var(--vtp-accent-text) !important;
    }
    html footer,
    html div[class*="border-t"][class*="bg-black"] {
      background: var(--vtp-surface) !important;
      border-top: 1px solid var(--vtp-border) !important;
      color: var(--vtp-ink) !important;
    }

    /* ---- Layout Panes ---- */
    html .audio-pane,
    html .passage-pane,
    html .questions-pane {
      background: var(--vtp-bg) !important;
      border-color: var(--vtp-border) !important;
    }

    /* ---- Cards, Panels, Modals, Inputs ---- */
    html .card,
    html .pillar,
    html .case-card,
    html .model-essay,
    html .modal-box,
    html .tpl-input,
    html .tpl-tab,
    html .btn-ghost,
    html .opt,
    html .formula,
    html .tpl-meta,
    html .tpl-starter-prefix,
    html .tpl-word-count,
    html [class*="card"],
    html .module-mock,
    html .q-box,
    html .audio-player-card {
      background: var(--vtp-surface) !important;
      border-color: var(--vtp-border) !important;
      color: var(--vtp-ink) !important;
    }
    html.light :is(.card, .pillar, .case-card, .model-essay, .module-mock, .q-box, .audio-player-card) {
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.04) !important;
    }
    html.dark :is(.card, .pillar, .case-card, .model-essay, .module-mock, .q-box, .audio-player-card) {
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28) !important;
    }

    /* Inputs & Selects in Dark/Light */
    html input[type="text"],
    html input[type="search"],
    html input[type="number"],
    html input[type="email"],
    html textarea,
    html select,
    html .input-fill {
      background: var(--vtp-surface) !important;
      border-color: var(--vtp-border) !important;
      color: var(--vtp-ink) !important;
    }
    html input:focus,
    html textarea:focus,
    html select:focus,
    html .input-fill:focus {
      border-color: var(--vtp-accent) !important;
      box-shadow: 0 0 0 3px var(--vtp-accent-soft) !important;
    }
    html option {
      background: var(--vtp-surface) !important;
      color: var(--vtp-ink) !important;
    }

    /* ---- Primary Buttons & Play Controls (Cobalt + White Ink) ---- */
    html button#playBtn,
    html .btn-primary,
    html .bg-\\[\\#FACC15\\],
    html .bg-\\[\\#facc15\\],
    html .bg-\\[\\#eab308\\],
    html .bg-yellow-400,
    html .bg-yellow-500 {
      background-color: var(--vtp-accent) !important;
      border-color: var(--vtp-accent-hover) !important;
      color: #FFFFFF !important;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.24) !important;
    }
    html button#playBtn:hover,
    html .btn-primary:hover,
    html .bg-\\[\\#FACC15\\]:hover,
    html .bg-\\[\\#facc15\\]:hover,
    html .bg-yellow-400:hover {
      background-color: var(--vtp-accent-hover) !important;
      color: #FFFFFF !important;
    }
    html button[onclick="stopAudio()"] {
      background: var(--vtp-surface-subtle) !important;
      border: 1px solid var(--vtp-border) !important;
      color: var(--vtp-ink-soft) !important;
    }

    /* ---- Soft Accent Banners, Instruction Boxes & Timers ---- */
    html .timer-pill {
      background: var(--vtp-accent-soft) !important;
      color: var(--vtp-accent-text) !important;
      border: 1px solid var(--vtp-accent-border) !important;
    }
    html header .timer-pill,
    html header span#timerText {
      color: var(--vtp-accent-text) !important;
    }
    html div[class*="bg-teal-500/8"],
    html div[class*="border-teal-500"],
    html div[class*="text-teal-200"],
    html .instruction-box,
    html div[class*="bg-teal-500/10"],
    html .audio-player-card div[class*="bg-black/20"],
    html .feedback.tip,
    html .bg-\\[\\#fefce8\\],
    html .bg-\\[\\#fef9c3\\],
    html .bg-\\[\\#FEFCE8\\],
    html .bg-\\[\\#FEF9C3\\],
    html .bg-yellow-50,
    html .bg-yellow-100 {
      background-color: var(--vtp-accent-soft) !important;
      border-color: var(--vtp-accent-border) !important;
      color: var(--vtp-ink) !important;
    }
    html .instruction-box strong,
    html .instruction-box a,
    html .text-\\[\\#854d0e\\],
    html .text-\\[\\#a16207\\],
    html .text-\\[\\#854D0E\\],
    html .text-\\[\\#A16207\\],
    html .text-yellow-600,
    html .text-yellow-700,
    html .text-yellow-800 {
      color: var(--vtp-accent-text) !important;
    }

    /* ---- Blueprint Grid ---- */
    html .blueprint {
      background:
        linear-gradient(rgba(59, 130, 246, 0.08) 1px, transparent 1px) 0 0/24px 24px,
        linear-gradient(90deg, rgba(59, 130, 246, 0.08) 1px, transparent 1px) 0 0/24px 24px,
        var(--vtp-surface) !important;
      border-color: var(--vtp-accent-border) !important;
      color: var(--vtp-ink) !important;
    }

    /* ---- Modal Backdrop ---- */
    html .modal-backdrop {
      background: rgba(11, 15, 25, 0.62) !important;
      backdrop-filter: blur(4px) !important;
    }
    html .modal-head {
      background: var(--vtp-surface) !important;
      border-bottom: 1px solid var(--vtp-border) !important;
      color: var(--vtp-ink) !important;
    }

    /* ---- Quiz Options & Semantic Feedback ---- */
    html .opt:hover {
      background: var(--vtp-accent-soft) !important;
      border-color: var(--vtp-accent) !important;
    }
    html .opt.correct {
      border-color: #10B981 !important;
      background: rgba(16, 185, 129, 0.12) !important;
      color: var(--green) !important;
    }
    html .opt.wrong {
      border-color: #F43F5E !important;
      background: rgba(244, 63, 94, 0.12) !important;
      color: var(--terra) !important;
    }
    html .feedback.good {
      border-color: #10B981 !important;
      background: rgba(16, 185, 129, 0.09) !important;
    }
    html .feedback.bad {
      border-color: #F43F5E !important;
      background: rgba(244, 63, 94, 0.09) !important;
    }

    /* ---- Badges ---- */
    html .badge[style*="terra"] {
      background: rgba(244, 63, 94, 0.12) !important;
      color: var(--terra) !important;
      border: 1px solid rgba(244, 63, 94, 0.28) !important;
    }
    html .badge[style*="green"] {
      background: rgba(16, 185, 129, 0.12) !important;
      color: var(--green) !important;
      border: 1px solid rgba(16, 185, 129, 0.28) !important;
    }
    html .badge[style*="gold"] {
      background: var(--vtp-accent-soft) !important;
      color: var(--vtp-accent-text) !important;
      border: 1px solid var(--vtp-accent-border) !important;
    }

    /* ---- Passage & Text Contrast ---- */
    html .q-box p,
    html .instruction-box p {
      color: var(--vtp-ink) !important;
    }
    html #passageContent p,
    html #passageContent span,
    html #passageContent li {
      color: var(--vtp-ink-soft) !important;
    }
    html #passageContent h1,
    html #passageContent h2,
    html #passageContent h3,
    html #passageContent strong {
      color: var(--vtp-ink) !important;
    }

    /* Tailwind Utility Harmony */
    html .text-stone-500, html .text-stone-600, html .text-stone-700,
    html .text-gray-500, html .text-gray-600, html .text-gray-700,
    html .text-slate-500, html .text-slate-600, html .text-slate-700 {
      color: var(--vtp-ink-soft) !important;
    }
    html .text-stone-800, html .text-stone-900,
    html .text-gray-800, html .text-gray-900,
    html .text-slate-800, html .text-slate-900 {
      color: var(--vtp-ink) !important;
    }
    html .bg-white {
      background-color: var(--vtp-surface) !important;
    }
    html .bg-gray-50, html .bg-gray-100,
    html .bg-stone-50, html .bg-stone-100,
    html .bg-slate-50, html .bg-slate-100 {
      background-color: var(--vtp-surface-subtle) !important;
    }
    html .border,
    html .border-gray-200,
    html .border-stone-200,
    html .border-slate-200,
    html .divide-gray-200 > :not([hidden]) ~ :not([hidden]) {
      border-color: var(--vtp-border) !important;
    }

    /* ---- Active MCQ / TFNG Controls ---- */
    html button[onclick*="selectOption"] {
      background-color: var(--vtp-surface) !important;
      border-color: var(--vtp-border) !important;
      color: var(--vtp-ink-soft) !important;
    }
    html button[onclick*="selectOption"]:hover {
      background-color: var(--vtp-accent-soft) !important;
      border-color: var(--vtp-accent) !important;
      color: var(--vtp-ink) !important;
    }
    html button[onclick*="selectOption"][class*="bg-purple-600/30"] {
      background-color: var(--vtp-accent-soft) !important;
      border-color: var(--vtp-accent) !important;
      color: var(--vtp-ink) !important;
      font-weight: 700 !important;
    }
    html button[onclick*="selectOption"][class*="bg-purple-600/30"] span {
      color: var(--vtp-accent-text) !important;
    }
    html button[onclick*="selectOption"][class*="bg-purple-600"]:not([class*="/30"]) {
      background-color: var(--vtp-accent) !important;
      border-color: var(--vtp-accent-hover) !important;
      color: #FFFFFF !important;
      font-weight: 700 !important;
    }

    /* ---- Bottom Nav Tray ---- */
    html .q-nav-btn {
      background: var(--vtp-surface) !important;
      border-color: var(--vtp-border) !important;
      color: var(--vtp-ink-soft) !important;
    }
    html .q-nav-btn.current {
      border-color: var(--vtp-accent) !important;
      color: var(--vtp-accent-text) !important;
      box-shadow: 0 0 0 2px var(--vtp-accent-soft) !important;
    }
    html .q-nav-btn.answered {
      background: var(--vtp-accent-soft) !important;
      border-color: var(--vtp-accent) !important;
      color: var(--vtp-accent-text) !important;
    }
    html .q-nav-btn.flagged {
      border-color: #D97706 !important;
      background: rgba(217, 119, 6, 0.12) !important;
      color: #D97706 !important;
    }

    /* ---- Passage Highlight Markers (Preserved) ---- */
    html.light .marker-yellow { background: linear-gradient(transparent 60%, rgba(250, 204, 21, 0.45) 60%) !important; }
    html.dark  .marker-yellow { background: rgba(250, 204, 21, 0.25) !important; }
    html .marker-pink  { background: linear-gradient(transparent 60%, rgba(244, 114, 182, 0.36) 60%) !important; }
    html .marker-green { background: linear-gradient(transparent 60%, rgba(74, 222, 128, 0.36) 60%) !important; }
    html .marker-blue  { background: linear-gradient(transparent 60%, rgba(96, 165, 250, 0.36) 60%) !important; }

    /* ---- Essay Annotation Markers ---- */
    html.light .annot-paraphrase { background-color: rgba(253, 224, 71, 0.32) !important; color: #854D0E !important; }
    html.dark  .annot-paraphrase { background-color: rgba(250, 204, 21, 0.20) !important; color: #FDE047 !important; }
    html.light .annot-thesis { background-color: rgba(96, 165, 250, 0.26) !important; color: #1E40AF !important; }
    html.dark  .annot-thesis { background-color: rgba(59, 130, 246, 0.24) !important; color: #93C5FD !important; }
    html.light .annot-topic { background-color: rgba(74, 222, 128, 0.26) !important; color: #166534 !important; }
    html.dark  .annot-topic { background-color: rgba(16, 185, 129, 0.22) !important; color: #6EE7B7 !important; }
    html.light .annot-cohesion { background-color: rgba(244, 114, 182, 0.26) !important; color: #9D174D !important; }
    html.dark  .annot-cohesion { background-color: rgba(244, 114, 182, 0.22) !important; color: #F9A8D4 !important; }
    html.light .annot-lexis { background-color: rgba(192, 132, 252, 0.26) !important; color: #6B21A8 !important; }
    html.dark  .annot-lexis { background-color: rgba(168, 85, 247, 0.22) !important; color: #D8B4FE !important; }

    /* Hide legacy duplicate theme toggle buttons if page defines its own broken one */
    #darkModeToggle,
    .theme-toggle-btn {
      display: none !important;
    }

    /* Tables in Dark Mode */
    html.dark table,
    html.dark th,
    html.dark td {
      border-color: var(--vtp-border) !important;
    }
    html.dark th {
      background-color: var(--vtp-surface-subtle) !important;
      color: var(--vtp-ink) !important;
    }
    html.dark code,
    html.dark pre {
      background-color: var(--vtp-surface-subtle) !important;
      color: var(--vtp-ink) !important;
      border-color: var(--vtp-border) !important;
    }
  `;
  document.head.appendChild(styleEl);

  // ---- 3. Inject subtle floating theme toggle button on sub-pages ----
  function mountFloatingToggle() {
    if (!document.body || document.getElementById('vtp-subpage-theme-btn')) return;
    var btn = document.createElement('button');
    btn.id = 'vtp-subpage-theme-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Toggle light and dark theme');
    btn.style.cssText =
      'position:fixed;right:18px;bottom:18px;z-index:9999;display:inline-flex;align-items:center;gap:6px;' +
      'padding:8px 12px;border-radius:999px;font-family:Inter,system-ui,sans-serif;font-size:12px;font-weight:700;' +
      'cursor:pointer;background:var(--vtp-surface);color:var(--vtp-ink);border:1px solid var(--vtp-border);' +
      'box-shadow:0 6px 20px rgba(15,23,42,0.14);transition:transform .15s,border-color .15s;';
    function syncLabel() {
      var isDark = document.documentElement.getAttribute('data-vtp-theme') === 'dark';
      btn.textContent = isDark ? '☀ Light' : '☾ Dark';
    }
    syncLabel();
    btn.addEventListener('click', function () {
      window.toggleVtpTheme();
      syncLabel();
    });
    window.addEventListener('storage', function (ev) {
      if (ev.key === 'viatestprep_theme') syncLabel();
    });
    document.body.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountFloatingToggle);
  } else {
    mountFloatingToggle();
  }
})();
