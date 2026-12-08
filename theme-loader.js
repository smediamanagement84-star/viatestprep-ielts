/**
 * ViATestPrep — Universal Theme Loader (Daylight Slate & Vivid Cobalt)
 * --------------------------------------------------------------------
 * Applies one crisp, friendly, high-craft light design system across all
 * resource, lesson, UKVI, and PTE sub-pages.
 *
 * Semantic colors (emerald = correct, rose = wrong, amber = warning) and
 * reading passage highlighter markers (.marker-yellow, etc.) are preserved.
 *
 * © 2026 ViATestPrep. All Rights Reserved.
 */

(function () {
  'use strict';

  function enforceLightTheme() {
    var root = document.documentElement;
    root.setAttribute('data-vtp-theme', 'light');
    root.classList.remove('dark');
    root.classList.add('light');
    try {
      localStorage.removeItem('viatestprep_theme');
    } catch (e) {}
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', '#F6F8FC');
    }
  }

  enforceLightTheme();

  // Safe no-op stubs in case any legacy inline handler references them
  window.applyVtpTheme = enforceLightTheme;
  window.toggleVtpTheme = enforceLightTheme;

  // Inject Unified Daylight Slate & Vivid Cobalt Stylesheet
  var styleEl = document.createElement('style');
  styleEl.id = 'vtp-unified-theme-overrides';
  styleEl.textContent = `
    :root,
    html,
    html.light,
    html[data-vtp-theme="light"] {
      color-scheme: light;
      --vtp-bg: #F6F8FC;
      --vtp-surface: #FFFFFF;
      --vtp-surface-subtle: #EEF2F7;
      --vtp-ink: #0F172A;
      --vtp-ink-soft: #475569;
      --vtp-ink-muted: #64748B;
      --vtp-border: rgba(15, 23, 42, 0.08);
      --vtp-border-strong: rgba(15, 23, 42, 0.16);
      --vtp-accent: #2563EB;
      --vtp-accent-hover: #1D4ED8;
      --vtp-accent-text: #1E40AF;
      --vtp-accent-soft: #EFF6FF;
      --vtp-accent-border: #BFDBFE;
      /* Map common lesson variables without breaking semantic --green / --terra */
      --paper: #FFFFFF !important;
      --page-bg: #F6F8FC !important;
      --ink: #0F172A !important;
      --soft: #475569 !important;
      --line: rgba(15, 23, 42, 0.08) !important;
      --accent: #2563EB !important;
      --navy: #1E3A8A !important;
      --navy-d: #1D4ED8 !important;
      --gold: #2563EB !important;
      --blue: #2563EB !important;
      --green: #059669;
      --terra: #E11D48;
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

    /* ---- Header, Lesson Sticky Toolbar & Footer ---- */
    html header,
    html header[class*="bg-black"],
    html header.bg-black\\/40,
    html .site-header,
    html .topbar,
    html .toolbar {
      background: rgba(255, 255, 255, 0.92) !important;
      border-bottom: 1px solid var(--vtp-border) !important;
      color: var(--vtp-ink) !important;
      backdrop-filter: saturate(150%) blur(14px) !important;
      -webkit-backdrop-filter: saturate(150%) blur(14px) !important;
    }
    html .toolbar .nav-step {
      color: var(--vtp-ink-soft) !important;
      padding: 4px 8px;
      border-radius: 7px;
      font-size: 12px !important;
      font-weight: 500;
      transition: color 0.15s ease, background-color 0.15s ease;
    }
    html .toolbar .nav-step:hover {
      color: var(--vtp-accent-text) !important;
      background: var(--vtp-accent-soft) !important;
    }
    html .chip {
      background: var(--vtp-accent-soft) !important;
      color: var(--vtp-accent-text) !important;
      border: 1px solid var(--vtp-accent-border) !important;
      border-radius: 7px !important;
      letter-spacing: 0.06em !important;
    }
    html .badge {
      border-radius: 7px !important;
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
    html :is(.card, .pillar, .case-card, .model-essay, .module-mock, .q-box, .audio-player-card) {
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03), 0 6px 20px -12px rgba(15, 23, 42, 0.08) !important;
    }

    /* Inputs & Selects */
    html input[type="text"],
    html input[type="search"],
    html input[type="number"],
    html input[type="email"],
    html textarea,
    html select,
    html .input-fill {
      background: var(--vtp-surface) !important;
      border-color: var(--vtp-border-strong) !important;
      color: var(--vtp-ink) !important;
    }
    html input:focus,
    html textarea:focus,
    html select:focus,
    html .input-fill:focus {
      border-color: var(--vtp-accent) !important;
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14) !important;
    }
    html option {
      background: var(--vtp-surface) !important;
      color: var(--vtp-ink) !important;
    }

    /* ---- Primary Buttons & Play Controls (Vivid Cobalt + White Ink) ---- */
    html button#playBtn,
    html .btn-primary,
    html .bg-\\[\\#FACC15\\],
    html .bg-\\[\\#facc15\\],
    html .bg-\\[\\#eab308\\],
    html .bg-yellow-400,
    html .bg-yellow-500 {
      background-color: var(--vtp-accent) !important;
      border-color: var(--vtp-accent) !important;
      color: #FFFFFF !important;
      box-shadow: 0 1px 2px rgba(37, 99, 235, 0.22), 0 6px 16px -6px rgba(37, 99, 235, 0.36) !important;
    }
    html button#playBtn:hover,
    html .btn-primary:hover,
    html .bg-\\[\\#FACC15\\]:hover,
    html .bg-\\[\\#facc15\\]:hover,
    html .bg-yellow-400:hover {
      background-color: var(--vtp-accent-hover) !important;
      border-color: var(--vtp-accent-hover) !important;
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
        linear-gradient(rgba(37, 99, 235, 0.06) 1px, transparent 1px) 0 0/24px 24px,
        linear-gradient(90deg, rgba(37, 99, 235, 0.06) 1px, transparent 1px) 0 0/24px 24px,
        var(--vtp-surface) !important;
      border-color: var(--vtp-accent-border) !important;
      color: var(--vtp-ink) !important;
    }

    /* ---- Modal Backdrop ---- */
    html .modal-backdrop {
      background: rgba(15, 23, 42, 0.45) !important;
      backdrop-filter: blur(6px) !important;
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
      background: #ECFDF5 !important;
      color: #065F46 !important;
    }
    html .opt.wrong {
      border-color: #F43F5E !important;
      background: #FFF1F2 !important;
      color: #9F1239 !important;
    }
    html .feedback.good {
      border-color: #A7F3D0 !important;
      background: #ECFDF5 !important;
    }
    html .feedback.bad {
      border-color: #FECDD3 !important;
      background: #FFF1F2 !important;
    }

    /* ---- Badges ---- */
    html .badge[style*="terra"] {
      background: #FFF1F2 !important;
      color: #BE123C !important;
      border: 1px solid #FECDD3 !important;
    }
    html .badge[style*="green"] {
      background: #ECFDF5 !important;
      color: #047857 !important;
      border: 1px solid #A7F3D0 !important;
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
      background: #FFFBEB !important;
      color: #B45309 !important;
    }

    /* ---- Passage Highlight Markers (Preserved) ---- */
    html .marker-yellow { background: linear-gradient(transparent 62%, rgba(250, 204, 21, 0.42) 62%) !important; color: #0F172A !important; padding: 0 3px; border-radius: 2px; }
    html .marker-pink   { background: linear-gradient(transparent 62%, rgba(244, 114, 182, 0.34) 62%) !important; }
    html .marker-green  { background: linear-gradient(transparent 62%, rgba(74, 222, 128, 0.34) 62%) !important; }
    html .marker-blue   { background: linear-gradient(transparent 62%, rgba(96, 165, 250, 0.34) 62%) !important; }

    /* ---- Essay Annotation Markers ---- */
    html .annot-paraphrase { background-color: rgba(253, 224, 71, 0.32) !important; color: #854D0E !important; }
    html .annot-thesis     { background-color: rgba(96, 165, 250, 0.24) !important; color: #1E40AF !important; }
    html .annot-topic      { background-color: rgba(74, 222, 128, 0.24) !important; color: #166534 !important; }
    html .annot-cohesion   { background-color: rgba(244, 114, 182, 0.24) !important; color: #9D174D !important; }
    html .annot-lexis      { background-color: rgba(192, 132, 252, 0.24) !important; color: #6B21A8 !important; }

    /* Hide any legacy theme toggle buttons on standalone pages */
    #darkModeToggle,
    #vtp-subpage-theme-btn,
    .theme-toggle-btn,
    [data-vtp-theme-btn] {
      display: none !important;
    }
  `;
  document.head.appendChild(styleEl);
})();
