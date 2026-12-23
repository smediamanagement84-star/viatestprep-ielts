/* =========================================================================
 * ViaTestPrep — Upgraded PTE Academic & Core Interactive Practice Engine
 * Zero fabricated AI scores. Every metric shown is real & browser-computed:
 * word counts, Levenshtein edit distance, SpeechRecognition word diff,
 * estimated WPM, Web Audio mic level energy, and localStorage mastery.
 * ========================================================================= */
(function () {
  'use strict';

  const STORAGE_KEY_BASE = 'vtp_pte_progress_v2';
  function getStorageKey() {
    try {
      const sid = (localStorage.getItem('viatestprep_active_student_id') || '').trim();
      return sid ? STORAGE_KEY_BASE + '::' + sid : STORAGE_KEY_BASE;
    } catch (_) {
      return STORAGE_KEY_BASE;
    }
  }
  const MOD_LABELS = {
    reading: 'Reading',
    listening: 'Listening',
    writing: 'Writing',
    speaking: 'Speaking'
  };
  const TASK_COUNTS_FALLBACK = { reading: 0, listening: 0, writing: 0, speaking: 0 };

  const FUNCTION_WORDS = new Set([
    'the', 'a', 'an', 'of', 'and', 'in', 'to', 'for', 'is', 'are', 'was',
    'were', 'be', 'as', 'by', 'on', 'or', 'at', 'it', 'that', 'this', 'with', 'from'
  ]);

  const INFORMAL_PATTERNS = [
    { re: /\bgonna\b/gi, label: 'gonna' },
    { re: /\bwanna\b/gi, label: 'wanna' },
    { re: /\bgotta\b/gi, label: 'gotta' },
    { re: /\bkids\b/gi, label: 'kids' },
    { re: /\ba lot of\b/gi, label: 'a lot of' },
    { re: /\blots of\b/gi, label: 'lots of' },
    { re: /\bstuff\b/gi, label: 'stuff' },
    { re: /\bthings\b/gi, label: 'things' },
    { re: /\bvery good\b/gi, label: 'very good' },
    { re: /\bvery bad\b/gi, label: 'very bad' },
    { re: /\bbig problem\b/gi, label: 'big problem' },
    { re: /\bget\b|\bgot\b|\bgetting\b/gi, label: 'get/got' }
  ];

  const SPELLING_PAIRS = [
    ['colour', 'color'], ['favour', 'favor'], ['honour', 'honor'], ['behaviour', 'behavior'],
    ['centre', 'center'], ['metre', 'meter'], ['theatre', 'theater'], ['programme', 'program'],
    ['analyse', 'analyze'], ['organise', 'organize'], ['recognise', 'recognize'], ['realise', 'realize'],
    ['emphasise', 'emphasize'], ['criticise', 'criticize'], ['defence', 'defense'], ['offence', 'offense'],
    ['travelling', 'traveling'], ['cancelled', 'canceled'], ['labelled', 'labeled'], ['licence', 'license'],
    ['apologise', 'apologize'], ['summarise', 'summarize'], ['prioritise', 'prioritize'],
    ['minimise', 'minimize'], ['maximise', 'maximize'], ['utilise', 'utilize'],
    ['industrialise', 'industrialize'], ['urbanise', 'urbanize'], ['modernise', 'modernize'],
    ['globalise', 'globalize'], ['catalogue', 'catalog'], ['dialogue', 'dialog'],
    ['ageing', 'aging'], ['judgement', 'judgment'], ['fulfil', 'fulfill'], ['enrol', 'enroll'],
    ['modelling', 'modeling'], ['neighbourhood', 'neighborhood'], ['labour', 'labor'],
    ['rumour', 'rumor'], ['humour', 'humor'], ['rigour', 'rigor'], ['fuelled', 'fueled']
  ];

  const initialized = new Set();
  const activeTimers = new Set();
  const activeCleanups = new Set();
  let activeAudioCtx = null;
  let currentModule = null;
  let currentSpeechToken = 0;
  let cachedVoices = [];
  let selectedVoiceURI = '';
  let selectedSpeed = 1.0;

  // ── Progress Store (localStorage) ──────────────────────────────────────────
  function loadStore() {
    try {
      const raw = localStorage.getItem(getStorageKey());
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveStore(store) {
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(store));
    } catch (_) { /* storage quota or private mode */ }
  }

  function getItemKey(taskKey, itemId) {
    return taskKey + '::' + itemId;
  }

  function getRecord(taskKey, itemId) {
    const store = loadStore();
    return store[getItemKey(taskKey, itemId)] || null;
  }

  function recordAttempt(taskKey, itemId, score, maxScore) {
    const store = loadStore();
    const k = getItemKey(taskKey, itemId);
    const prev = store[k] || {};
    const pct = maxScore > 0 ? Math.round((Math.max(0, score) / maxScore) * 100) : 100;
    const bestPct = typeof prev.bestPct === 'number' ? Math.max(prev.bestPct, pct) : pct;
    const bestScore = typeof prev.bestScore === 'number'
      ? (pct >= (prev.bestPct || 0) ? Math.max(0, score) : prev.bestScore)
      : Math.max(0, score);
    store[k] = {
      attempted: true,
      bestPct,
      bestScore,
      maxScore,
      bookmarked: !!prev.bookmarked,
      lastAt: Date.now()
    };
    saveStore(store);
    refreshModuleSummary();
  }

  function toggleBookmark(taskKey, itemId) {
    const store = loadStore();
    const k = getItemKey(taskKey, itemId);
    const prev = store[k] || {};
    store[k] = {
      attempted: !!prev.attempted,
      bestPct: prev.bestPct,
      bestScore: prev.bestScore,
      maxScore: prev.maxScore,
      bookmarked: !prev.bookmarked,
      lastAt: prev.lastAt || 0
    };
    saveStore(store);
    refreshModuleSummary();
    return store[k].bookmarked;
  }

  function getTaskItemIds(mod, taskKey, arr) {
    return (arr || []).map((it, idx) => (it && it.id) ? String(it.id) : (taskKey + '-' + (idx + 1)));
  }

  function getModuleSummary(mod) {
    const D = window.PTE_PRACTICE_DATA && window.PTE_PRACTICE_DATA[mod];
    if (!D) return { total: 0, completed: 0, avgPct: null, saved: 0 };
    const store = loadStore();
    let total = 0;
    let completed = 0;
    let pctSum = 0;
    let saved = 0;
    Object.keys(D).forEach(sub => {
      const taskKey = mod + ':' + sub;
      const arr = D[sub] || [];
      total += arr.length;
      getTaskItemIds(mod, taskKey, arr).forEach(id => {
        const rec = store[getItemKey(taskKey, id)];
        if (rec) {
          if (rec.attempted) {
            completed++;
            pctSum += typeof rec.bestPct === 'number' ? rec.bestPct : 100;
          }
          if (rec.bookmarked) saved++;
        }
      });
    });
    return {
      total,
      completed,
      avgPct: completed > 0 ? Math.round(pctSum / completed) : null,
      saved
    };
  }

  function resetModuleProgress(mod) {
    const store = loadStore();
    const prefix = mod + ':';
    Object.keys(store).forEach(k => {
      if (k.startsWith(prefix)) delete store[k];
    });
    saveStore(store);
    refreshModuleSummary();
  }

  // ── Utilities ──────────────────────────────────────────────────────────────
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normWord(w) {
    return String(w || '').toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
  }

  function countWords(text) {
    const t = String(text || '').trim();
    return t ? t.split(/\s+/).filter(Boolean).length : 0;
  }

  function splitWords(text) {
    const t = String(text || '').trim();
    return t ? t.split(/\s+/).filter(Boolean) : [];
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function safeTimer(fn, ms, kind) {
    const id = kind === 'interval' ? setInterval(fn, ms) : setTimeout(() => {
      activeTimers.delete(entry);
      fn();
    }, ms);
    const entry = { id, kind: kind || 'timeout' };
    activeTimers.add(entry);
    return entry;
  }

  function clearSafeTimer(entry) {
    if (!entry) return;
    if (entry.kind === 'interval') clearInterval(entry.id);
    else clearTimeout(entry.id);
    activeTimers.delete(entry);
  }

  function stopAllSpeech() {
    currentSpeechToken++;
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
  }

  function stopAll() {
    stopAllSpeech();
    activeTimers.forEach(entry => {
      if (entry.kind === 'interval') clearInterval(entry.id);
      else clearTimeout(entry.id);
    });
    activeTimers.clear();
    activeCleanups.forEach(fn => {
      try { fn(); } catch (_) {}
    });
    activeCleanups.clear();
  }

  function getAudioCtx() {
    if (activeAudioCtx && activeAudioCtx.state !== 'closed') return activeAudioCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      activeAudioCtx = new Ctx();
      return activeAudioCtx;
    } catch (_) {
      return null;
    }
  }

  function playBeep(freq, durSec) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq || 880;
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (durSec || 0.35));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (durSec || 0.35) + 0.03);
    } catch (_) {}
  }

  function getEnglishVoices() {
    try {
      if (!window.speechSynthesis || !window.speechSynthesis.getVoices) return [];
      const all = window.speechSynthesis.getVoices() || [];
      const eng = all.filter(v => /^en\b/i.test(v.lang || ''));
      // Prefer GB / AU / US clarity ordering
      eng.sort((a, b) => {
        const rank = l => (/^en[-_]GB/i.test(l) ? 0 : /^en[-_]AU/i.test(l) ? 1 : /^en[-_]US/i.test(l) ? 2 : 3);
        const r = rank(a.lang) - rank(b.lang);
        return r !== 0 ? r : String(a.name).localeCompare(String(b.name));
      });
      cachedVoices = eng;
      return eng;
    } catch (_) {
      return [];
    }
  }

  function pickVoice() {
    const list = cachedVoices.length ? cachedVoices : getEnglishVoices();
    if (!list.length) return null;
    if (selectedVoiceURI) {
      const exact = list.find(v => v.voiceURI === selectedVoiceURI);
      if (exact) return exact;
    }
    return list[0];
  }

  function levenshtein(a, b) {
    const s = String(a || '');
    const t = String(b || '');
    const m = s.length;
    const n = t.length;
    if (!m) return n;
    if (!n) return m;
    let prev = new Array(n + 1);
    let curr = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      for (let j = 1; j <= n; j++) {
        const cost = s[i - 1] === t[j - 1] ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      const tmp = prev;
      prev = curr;
      curr = tmp;
    }
    return prev[n];
  }

  function detectSpellingMix(text) {
    const low = String(text || '').toLowerCase();
    const uk = [];
    const us = [];
    for (let i = 0; i < SPELLING_PAIRS.length; i++) {
      const b = SPELLING_PAIRS[i][0];
      const a = SPELLING_PAIRS[i][1];
      const bRe = new RegExp('\\b' + b + '\\w*\\b');
      const aRe = a === 'program'
        ? new RegExp('\\bprogram(?!me)\\w*\\b')
        : new RegExp('\\b' + a + '\\w*\\b');
      if (bRe.test(low)) uk.push(b);
      if (aRe.test(low)) us.push(a);
    }
    return { mixed: uk.length > 0 && us.length > 0, uk, us };
  }

  function detectInformalWords(text) {
    const found = [];
    INFORMAL_PATTERNS.forEach(p => {
      if (p.re.test(text)) found.push(p.label);
      p.re.lastIndex = 0;
    });
    return found;
  }

  function detectContractions(text) {
    const matches = String(text || '').match(/\b[a-zA-Z]+['’](?:t|re|ve|ll|d|m|s)\b/g) || [];
    // Filter out simple possessives cautiously: keep common contractions
    return matches.filter(m => !/^(?:student|city|nation|world|company|people|everyone|someone|today|year)['’]s$/i.test(m));
  }

  function sentenceStats(text) {
    const raw = String(text || '').trim();
    if (!raw) return { count: 0, avg: 0, min: 0, max: 0 };
    const sents = raw.split(/[.!?]+(?:\s+|$)/).map(s => s.trim()).filter(Boolean);
    if (!sents.length) return { count: 0, avg: 0, min: 0, max: 0 };
    const lens = sents.map(countWords);
    const sum = lens.reduce((a, b) => a + b, 0);
    return {
      count: sents.length,
      avg: Math.round((sum / lens.length) * 10) / 10,
      min: Math.min.apply(null, lens),
      max: Math.max.apply(null, lens)
    };
  }

  function computeWordDiff(targetText, userText) {
    const target = splitWords(targetText);
    const user = splitWords(userText);
    const tNorm = target.map(normWord);
    const uNorm = user.map(normWord);
    const m = tNorm.length;
    const n = uNorm.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = tNorm[i] === uNorm[j]
          ? 1 + dp[i + 1][j + 1]
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const matchedTarget = new Set();
    const matchedUser = new Set();
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (tNorm[i] === uNorm[j]) {
        matchedTarget.add(i);
        matchedUser.add(j);
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        i++;
      } else {
        j++;
      }
    }
    const unmatchedUserTokens = [];
    for (let k = 0; k < n; k++) {
      if (!matchedUser.has(k) && uNorm[k]) unmatchedUserTokens.push(uNorm[k]);
    }
    const closeTypos = [];
    const missedWords = [];
    const usedUser = new Set();
    for (let k = 0; k < m; k++) {
      if (matchedTarget.has(k)) continue;
      const tw = tNorm[k];
      if (!tw) continue;
      let bestIdx = -1;
      let bestDist = 99;
      for (let u = 0; u < unmatchedUserTokens.length; u++) {
        if (usedUser.has(u)) continue;
        const uw = unmatchedUserTokens[u];
        const maxD = tw.length >= 6 ? 2 : (tw.length >= 4 ? 1 : 0);
        if (!maxD) continue;
        const d = levenshtein(tw, uw);
        if (d > 0 && d <= maxD && d < bestDist) {
          bestDist = d;
          bestIdx = u;
        }
      }
      if (bestIdx >= 0) {
        usedUser.add(bestIdx);
        const uw = unmatchedUserTokens[bestIdx];
        const pluralHint = (uw + 's' === tw || tw + 's' === uw || uw + 'es' === tw || tw + 'es' === uw);
        closeTypos.push({ typed: uw, expected: target[k].replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, ''), dist: bestDist, pluralHint });
      } else {
        missedWords.push(target[k].replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, ''));
      }
    }
    return {
      target,
      user,
      matchedTarget,
      matchedUser,
      hits: matchedTarget.size,
      total: m,
      closeTypos,
      missedWords
    };
  }

  function renderPhrasedSafe(phrased) {
    // 1. Escape ALL source text first so no raw HTML can ever execute.
    let s = esc(phrased || '');
    // 2. Replace **bold stressed words** safely.
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong class="pte-prac-stress">$1</strong>');
    // 3. Replace // (full sentence pause) and / (short phrase pause).
    s = s.replace(/\s*\/\/\s*/g, ' <span class="pte-prac-pause-full" title="Full pause">∥</span> ');
    s = s.replace(/\s*\/\s*/g, ' <span class="pte-prac-pause" title="Short pause">│</span> ');
    return s;
  }

  function shuffleDifferent(arr) {
    const out = arr.slice();
    const origKey = arr.map(x => x.id).join(',');
    for (let attempt = 0; attempt < 8; attempt++) {
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = out[i];
        out[i] = out[j];
        out[j] = t;
      }
      if (out.length <= 1 || out.map(x => x.id).join(',') !== origKey) break;
    }
    return out;
  }

  function confirmInline(btn, labelText, onConfirm) {
    if (window.vtpConfirm && typeof window.vtpConfirm === 'function') {
      Promise.resolve(window.vtpConfirm(labelText)).then(ok => { if (ok) onConfirm(); });
      return;
    }
    if (btn.dataset.armed === '1') {
      btn.dataset.armed = '0';
      btn.textContent = btn.dataset.origLabel || labelText;
      onConfirm();
      return;
    }
    btn.dataset.origLabel = btn.textContent;
    btn.dataset.armed = '1';
    btn.textContent = 'Click again to confirm';
    safeTimer(() => {
      if (btn.dataset.armed === '1') {
        btn.dataset.armed = '0';
        btn.textContent = btn.dataset.origLabel;
      }
    }, 3500);
  }

  // ── CSS Injection (ZERO "card" substring in class names!) ──────────────────
  function injectStyles() {
    if (document.getElementById('pte-prac-styles')) return;
    const style = document.createElement('style');
    style.id = 'pte-prac-styles';
    style.textContent = `
      .pte-prac-mod-bar {
        display: flex; align-items: center; justify-content: space-between;
        flex-wrap: wrap; gap: 12px;
        background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;
        padding: 12px 16px; margin-bottom: 18px;
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
      }
      .pte-prac-mod-stats { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; }
      .pte-prac-mod-stat { display: flex; align-items: baseline; gap: 6px; font-size: 13px; color: #475569; }
      .pte-prac-mod-stat strong { font-size: 15px; font-weight: 800; color: #0f172a; font-variant-numeric: tabular-nums; }
      .pte-prac-mod-progress {
        width: 120px; height: 6px; background: #e2e8f0; border-radius: 999px; overflow: hidden;
      }
      .pte-prac-mod-progress-fill {
        height: 100%; background: #4f46e5; border-radius: 999px;
        transition: width 220ms cubic-bezier(0.22, 1, 0.36, 1);
      }

      .pte-prac-shell {
        margin-top: 24px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        padding: 20px;
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
        color: #0f172a;
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
      }
      .pte-prac-shell * { box-sizing: border-box; }
      .pte-prac-shell :focus-visible { outline: 2px solid #4f46e5; outline-offset: 2px; }

      .pte-prac-top {
        display: flex; align-items: flex-start; justify-content: space-between;
        gap: 12px; flex-wrap: wrap; padding-bottom: 14px;
        border-bottom: 1px solid #e2e8f0; margin-bottom: 14px;
      }
      .pte-prac-heading {
        font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
        font-size: 17px; font-weight: 800; color: #0f172a; letter-spacing: -0.015em; margin: 0 0 4px 0;
      }
      .pte-prac-meta {
        font-size: 12px; font-weight: 600; color: #64748b; line-height: 1.4;
      }
      .pte-prac-meta strong { color: #334155; font-weight: 700; }

      .pte-prac-toolbar {
        display: flex; align-items: center; justify-content: space-between;
        gap: 10px; flex-wrap: wrap; margin-bottom: 12px;
      }
      .pte-prac-filters {
        display: inline-flex; flex-wrap: wrap; gap: 4px;
        background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 3px;
      }
      .pte-prac-filter-btn {
        min-height: 30px; padding: 4px 10px; border-radius: 6px; border: none;
        background: transparent; color: #475569; font-size: 12px; font-weight: 600;
        cursor: pointer; transition: background 140ms ease, color 140ms ease;
      }
      .pte-prac-filter-btn:hover { color: #0f172a; background: #eef2ff; }
      .pte-prac-filter-btn.active { background: #0f172a; color: #ffffff; }

      .pte-prac-nav-strip {
        display: flex; align-items: center; justify-content: space-between;
        gap: 10px; flex-wrap: wrap; margin-bottom: 14px;
      }
      .pte-prac-nums { display: flex; flex-wrap: wrap; gap: 5px; }
      .pte-prac-num {
        position: relative; min-width: 34px; height: 34px; padding: 0 8px;
        border: 1px solid #cbd5e1; background: #ffffff; color: #334155;
        border-radius: 8px; font-size: 12px; font-weight: 700;
        font-variant-numeric: tabular-nums; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center;
        transition: border-color 140ms ease, background 140ms ease, color 140ms ease;
      }
      .pte-prac-num:hover { border-color: #6366f1; color: #312e81; }
      .pte-prac-num.active { background: #0f172a; border-color: #0f172a; color: #ffffff; }
      .pte-prac-num.st-good:not(.active) { border-color: #16a34a; background: #f0fdf4; color: #166534; }
      .pte-prac-num.st-mid:not(.active) { border-color: #d97706; background: #fffbeb; color: #92400e; }
      .pte-prac-num.st-low:not(.active) { border-color: #dc2626; background: #fef2f2; color: #991b1b; }
      .pte-prac-num-star {
        position: absolute; top: -4px; right: -4px; width: 12px; height: 12px;
        border-radius: 50%; background: #f59e0b; color: #ffffff;
        font-size: 8px; line-height: 12px; text-align: center;
      }

      .pte-prac-btn {
        min-height: 38px; padding: 7px 14px; border-radius: 8px;
        border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a;
        font-size: 13px; font-weight: 600; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        transition: background 140ms ease, border-color 140ms ease, transform 120ms ease;
        white-space: nowrap;
      }
      .pte-prac-btn:hover:not(:disabled) { background: #f8fafc; border-color: #94a3b8; }
      .pte-prac-btn:active:not(:disabled) { transform: scale(0.98); }
      .pte-prac-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .pte-prac-btn-sm { min-height: 32px; padding: 4px 10px; font-size: 12px; }
      .pte-prac-btn-primary { background: #0f172a; border-color: #0f172a; color: #ffffff; }
      .pte-prac-btn-primary:hover:not(:disabled) { background: #1e293b; border-color: #1e293b; }
      .pte-prac-btn-danger { border-color: #fecaca; color: #b91c1c; background: #fef2f2; }
      .pte-prac-btn-danger:hover:not(:disabled) { background: #fee2e2; border-color: #fca5a5; }
      .pte-prac-btn-saved { border-color: #f59e0b; background: #fffbeb; color: #92400e; }

      .pte-prac-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; align-items: center; }
      .pte-prac-hint-box {
        margin-bottom: 12px; padding: 10px 14px; border-radius: 8px;
        background: #eef2ff; border: 1px solid #c7d2fe; color: #312e81;
        font-size: 13px; line-height: 1.5;
      }
      .pte-prac-passage {
        background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px;
        padding: 16px; font-size: 15px; line-height: 1.85; color: #1e293b; margin-bottom: 14px;
      }
      .pte-prac-prompt {
        font-size: 14px; font-weight: 700; color: #0f172a; margin-bottom: 10px; line-height: 1.5;
      }

      /* Reading / Listening inputs & pools */
      .pte-prac-select {
        display: inline-block; min-width: 128px; padding: 4px 8px; margin: 2px 3px;
        border: 1px solid #94a3b8; border-radius: 6px; background: #ffffff;
        color: #0f172a; font-size: 14px; font-weight: 600; cursor: pointer;
      }
      .pte-prac-select.is-ok { border-color: #16a34a; background: #f0fdf4; color: #166534; }
      .pte-prac-select.is-bad { border-color: #dc2626; background: #fef2f2; color: #991b1b; }
      .pte-prac-pos-hint {
        font-size: 11px; font-weight: 700; color: #4f46e5;
        font-style: italic; margin-left: 2px;
      }

      .pte-prac-blank {
        display: inline-flex; align-items: center; justify-content: center; gap: 4px;
        min-width: 108px; min-height: 30px; padding: 2px 10px; margin: 2px 3px;
        border: 1.5px dashed #94a3b8; border-radius: 6px; background: #ffffff;
        color: #475569; font-size: 14px; font-weight: 600; cursor: pointer;
        vertical-align: baseline; transition: border-color 140ms ease, background 140ms ease;
      }
      .pte-prac-blank.is-active { border-color: #4f46e5; border-style: solid; background: #eef2ff; color: #312e81; }
      .pte-prac-blank.is-filled { border-style: solid; border-color: #64748b; background: #f1f5f9; color: #0f172a; }
      .pte-prac-blank.is-ok { border-style: solid; border-color: #16a34a; background: #f0fdf4; color: #166534; }
      .pte-prac-blank.is-bad { border-style: solid; border-color: #dc2626; background: #fef2f2; color: #991b1b; }

      .pte-prac-pool {
        display: flex; flex-wrap: wrap; gap: 8px; padding: 12px;
        background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; margin-bottom: 12px;
      }
      .pte-prac-bank-word {
        min-height: 34px; padding: 5px 12px; border: 1px solid #cbd5e1;
        border-radius: 8px; background: #ffffff; color: #0f172a;
        font-size: 13px; font-weight: 600; cursor: pointer;
        transition: border-color 140ms ease, background 140ms ease;
      }
      .pte-prac-bank-word:hover:not(:disabled) { border-color: #4f46e5; background: #eef2ff; }
      .pte-prac-bank-word.is-picked { border-color: #4f46e5; background: #4f46e5; color: #ffffff; }
      .pte-prac-bank-word.is-used { opacity: 0.35; text-decoration: line-through; cursor: default; }

      /* Options */
      .pte-prac-opts { display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px; }
      .pte-prac-opt {
        display: flex; align-items: flex-start; gap: 10px; padding: 12px 14px;
        border: 1px solid #e2e8f0; border-radius: 10px; background: #ffffff;
        cursor: pointer; transition: border-color 140ms ease, background 140ms ease;
      }
      .pte-prac-opt:hover { border-color: #94a3b8; background: #f8fafc; }
      .pte-prac-opt.is-selected { border-color: #4f46e5; background: #eef2ff; }
      .pte-prac-opt.is-ok { border-color: #16a34a; background: #f0fdf4; }
      .pte-prac-opt.is-bad { border-color: #dc2626; background: #fef2f2; }
      .pte-prac-opt.is-missed { border-color: #d97706; background: #fffbeb; }
      .pte-prac-opt input { margin-top: 3px; accent-color: #0f172a; flex-shrink: 0; }
      .pte-prac-opt-body { flex: 1; font-size: 14px; line-height: 1.5; color: #1e293b; }
      .pte-prac-opt-tag {
        display: inline-block; margin-left: 6px; font-size: 11px; font-weight: 700;
        color: #334155; background: #e2e8f0; padding: 1px 6px; border-radius: 4px;
      }
      .pte-prac-opt-tag.tag-ok { background: #dcfce7; color: #166534; }
      .pte-prac-opt-tag.tag-bad { background: #fee2e2; color: #991b1b; }
      .pte-prac-opt-exp { font-size: 12.5px; color: #475569; margin-top: 4px; line-height: 1.45; }

      /* Re-order Paragraph */
      .pte-prac-rop-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; }
      .pte-prac-rop-row {
        display: flex; align-items: center; gap: 10px; padding: 12px;
        border: 1px solid #cbd5e1; border-radius: 10px; background: #ffffff;
        cursor: grab; user-select: none; transition: border-color 140ms ease, background 140ms ease;
      }
      .pte-prac-rop-row:active { cursor: grabbing; }
      .pte-prac-rop-row.is-drag-over { border-color: #4f46e5; background: #eef2ff; }
      .pte-prac-rop-row.is-pair-ok { border-color: #16a34a; background: #f0fdf4; }
      .pte-prac-rop-row.is-pair-bad { border-color: #dc2626; background: #fef2f2; }
      .pte-prac-rop-badge {
        min-width: 28px; height: 28px; border-radius: 6px;
        background: #f1f5f9; color: #0f172a; font-weight: 800; font-size: 12px;
        display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
      }
      .pte-prac-rop-text { flex: 1; font-size: 14px; line-height: 1.5; color: #1e293b; }
      .pte-prac-rop-ctrls { display: flex; flex-direction: column; gap: 3px; flex-shrink: 0; }
      .pte-prac-rop-move {
        width: 30px; height: 24px; border: 1px solid #cbd5e1; border-radius: 5px;
        background: #ffffff; color: #334155; font-size: 11px; cursor: pointer;
      }
      .pte-prac-rop-move:hover:not(:disabled) { background: #f1f5f9; }
      .pte-prac-rop-move:disabled { opacity: 0.35; cursor: not-allowed; }

      /* Audio Bar */
      .pte-prac-audio {
        display: flex; flex-direction: column; gap: 8px;
        background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px;
        padding: 12px; margin-bottom: 14px;
      }
      .pte-prac-audio-row {
        display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
      }
      .pte-prac-audio-select {
        min-height: 32px; padding: 3px 8px; border-radius: 6px;
        border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a;
        font-size: 12px; font-weight: 600; max-width: 210px;
      }
      .pte-prac-audio-track {
        width: 100%; height: 5px; border-radius: 999px; background: #e2e8f0; overflow: hidden;
      }
      .pte-prac-audio-fill {
        height: 100%; width: 0%; background: #4f46e5; border-radius: 999px;
        transition: width 120ms linear;
      }
      .pte-prac-audio-note { font-size: 12px; color: #475569; font-weight: 500; }

      /* HIW tokens */
      .pte-prac-hiw-text {
        background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px;
        padding: 16px; line-height: 2.05; font-size: 15px; margin-bottom: 12px;
      }
      .pte-prac-hiw-tok {
        display: inline-block; padding: 1px 4px; margin: 1px 1px; border-radius: 5px;
        cursor: pointer; border: 1px solid transparent; background: transparent;
        font: inherit; color: #1e293b; transition: background 120ms ease, border-color 120ms ease;
      }
      .pte-prac-hiw-tok:hover { background: #e2e8f0; }
      .pte-prac-hiw-tok.is-flagged { background: #fef08a; border-color: #eab308; color: #713f12; font-weight: 700; }
      .pte-prac-hiw-tok.is-hit { background: #dcfce7; border-color: #16a34a; color: #166534; font-weight: 700; }
      .pte-prac-hiw-tok.is-fp { background: #fee2e2; border-color: #dc2626; color: #991b1b; text-decoration: line-through; }
      .pte-prac-hiw-tok.is-miss { background: #ffedd5; border-color: #ea580c; color: #9a3412; font-weight: 700; }

      /* Inputs & Writing */
      .pte-prac-input, .pte-prac-textarea {
        width: 100%; border: 1px solid #cbd5e1; border-radius: 10px;
        padding: 10px 12px; font-family: inherit; font-size: 14px; color: #0f172a;
        background: #ffffff; line-height: 1.6;
      }
      .pte-prac-inline-input {
        display: inline-block; width: 140px; min-height: 30px; padding: 3px 8px; margin: 2px 3px;
        border: 1px solid #94a3b8; border-radius: 6px; font-size: 14px; font-weight: 600;
        background: #ffffff; color: #0f172a;
      }
      .pte-prac-inline-input.is-ok { border-color: #16a34a; background: #f0fdf4; color: #166534; }
      .pte-prac-inline-input.is-close { border-color: #d97706; background: #fffbeb; color: #92400e; }
      .pte-prac-inline-input.is-bad { border-color: #dc2626; background: #fef2f2; color: #991b1b; }

      .pte-prac-subtabs {
        display: inline-flex; gap: 4px; background: #f1f5f9;
        border: 1px solid #e2e8f0; border-radius: 8px; padding: 3px; margin-bottom: 12px;
      }
      .pte-prac-subtab {
        min-height: 32px; padding: 5px 12px; border: none; border-radius: 6px;
        background: transparent; color: #475569; font-size: 12.5px; font-weight: 700; cursor: pointer;
      }
      .pte-prac-subtab.active { background: #ffffff; color: #0f172a; box-shadow: 0 1px 2px rgba(15,23,42,0.08); }

      .pte-prac-meters {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 8px; margin: 10px 0;
      }
      .pte-prac-stat {
        padding: 10px 12px; border-radius: 8px; border: 1px solid #e2e8f0; background: #f8fafc;
      }
      .pte-prac-stat-k { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; }
      .pte-prac-stat-v { font-size: 15px; font-weight: 800; color: #0f172a; font-variant-numeric: tabular-nums; margin-top: 2px; }
      .pte-prac-stat.st-ok { background: #f0fdf4; border-color: #bbf7d0; }
      .pte-prac-stat.st-ok .pte-prac-stat-v { color: #166534; }
      .pte-prac-stat.st-warn { background: #fffbeb; border-color: #fde68a; }
      .pte-prac-stat.st-warn .pte-prac-stat-v { color: #92400e; }
      .pte-prac-stat.st-bad { background: #fef2f2; border-color: #fecaca; }
      .pte-prac-stat.st-bad .pte-prac-stat-v { color: #991b1b; }

      /* Phrasing guide */
      .pte-prac-stress { font-weight: 800; color: #0f172a; text-decoration: underline; text-decoration-color: #a5b4fc; text-decoration-thickness: 2px; text-underline-offset: 2px; }
      .pte-prac-pause { color: #4f46e5; font-weight: 800; padding: 0 2px; }
      .pte-prac-pause-full { color: #b45309; font-weight: 800; padding: 0 3px; }

      /* Recorder */
      .pte-prac-rec {
        border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 10px; padding: 14px; margin-bottom: 12px;
      }
      .pte-prac-rec-head {
        display: flex; align-items: center; justify-content: space-between;
        gap: 10px; flex-wrap: wrap; margin-bottom: 10px;
      }
      .pte-prac-rec-phase { font-size: 13px; font-weight: 700; color: #334155; }
      .pte-prac-rec-time { font-size: 20px; font-weight: 800; font-variant-numeric: tabular-nums; color: #0f172a; }
      .pte-prac-level-wrap {
        width: 100%; height: 8px; background: #e2e8f0; border-radius: 999px; overflow: hidden; margin: 8px 0;
      }
      .pte-prac-level-fill {
        height: 100%; width: 0%; background: #16a34a; border-radius: 999px;
        transition: width 80ms linear;
      }
      .pte-prac-pace {
        display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px;
      }
      .pte-prac-pace-step {
        font-size: 11.5px; font-weight: 600; color: #64748b;
        padding: 3px 8px; border-radius: 6px; border: 1px solid #e2e8f0; background: #ffffff;
        font-variant-numeric: tabular-nums;
      }
      .pte-prac-pace-step.active {
        border-color: #4f46e5; background: #eef2ff; color: #312e81; font-weight: 700;
      }

      /* Result & Model panels */
      .pte-prac-panel {
        margin-top: 12px; padding: 14px; border-radius: 10px;
        border: 1px solid #e2e8f0; background: #f8fafc; font-size: 13.5px; line-height: 1.6;
      }
      .pte-prac-panel.is-ok { background: #f0fdf4; border-color: #bbf7d0; color: #14532d; }
      .pte-prac-panel.is-warn { background: #fffbeb; border-color: #fde68a; color: #78350f; }
      .pte-prac-panel.is-bad { background: #fef2f2; border-color: #fecaca; color: #7f1d1d; }
      .pte-prac-panel h4 { margin: 0 0 6px 0; font-size: 13px; font-weight: 800; color: #0f172a; }
      .pte-prac-list { margin: 6px 0 0 18px; padding: 0; }
      .pte-prac-list li { margin-bottom: 4px; font-size: 13px; }
      .pte-prac-table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
      .pte-prac-table th, .pte-prac-table td {
        border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left;
      }
      .pte-prac-table th { background: #f1f5f9; font-weight: 700; color: #0f172a; font-size: 12px; }
      .pte-prac-diff-ok { background: #dcfce7; color: #166534; padding: 1px 4px; border-radius: 4px; font-weight: 600; }
      .pte-prac-diff-miss { background: #fee2e2; color: #991b1b; padding: 1px 4px; border-radius: 4px; text-decoration: underline; }
      .pte-prac-svg-wrap {
        background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px;
        padding: 12px; margin-bottom: 12px; overflow-x: auto;
      }
      .pte-prac-svg-wrap svg { display: block; max-width: 100%; height: auto; margin: 0 auto; }
      .pte-prac-speaker-live {
        padding: 8px 12px; border-radius: 8px; border: 1px solid #c7d2fe;
        background: #eef2ff; color: #312e81; font-size: 13px; font-weight: 700; margin-bottom: 10px;
      }
      .pte-prac-check-list { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
      .pte-prac-check-row { display: flex; align-items: flex-start; gap: 8px; font-size: 13px; color: #334155; cursor: pointer; }
      .pte-prac-check-row input { margin-top: 3px; accent-color: #0f172a; }
      .pte-prac-empty {
        padding: 20px; text-align: center; color: #64748b; font-size: 13.5px;
        border: 1px dashed #cbd5e1; border-radius: 10px; background: #f8fafc;
      }
      .pte-prac-chunk-box {
        display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0;
      }
      .pte-prac-chunk {
        padding: 6px 10px; border-radius: 8px; border: 1px solid #c7d2fe;
        background: #eef2ff; color: #1e1b4b; font-size: 14px; font-weight: 600;
      }

      @media (prefers-reduced-motion: reduce) {
        .pte-prac-shell *, .pte-prac-mod-bar * { transition: none !important; animation: none !important; }
      }
      @media (max-width: 640px) {
        .pte-prac-shell { padding: 14px; }
        .pte-prac-btn { min-height: 40px; }
        .pte-prac-num { min-width: 36px; height: 36px; }
        .pte-prac-inline-input { width: 120px; }
      }
    `;
    document.head.appendChild(style);
  }

  // ── Module Readiness Summary Strip (#pte-mod-summary) ──────────────────────
  function renderModuleSummary(mod, containerId) {
    const el = document.getElementById(containerId || 'pte-mod-summary');
    if (!el || !mod) return;
    const s = getModuleSummary(mod);
    const pct = s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0;
    const label = MOD_LABELS[mod] || mod;
    el.innerHTML = '';
    const bar = document.createElement('div');
    bar.className = 'pte-prac-mod-bar';
    bar.innerHTML = `
      <div class="pte-prac-mod-stats">
        <div class="pte-prac-mod-stat"><span>${esc(label)} progress</span> <strong>${s.completed} / ${s.total}</strong></div>
        <div class="pte-prac-mod-progress" aria-label="${pct}% completed">
          <div class="pte-prac-mod-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="pte-prac-mod-stat"><span>Avg accuracy</span> <strong>${s.avgPct == null ? '—' : s.avgPct + '%'}</strong></div>
        <div class="pte-prac-mod-stat"><span>Saved</span> <strong>${s.saved}</strong></div>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <button type="button" class="pte-prac-btn pte-prac-btn-sm pte-prac-btn-danger" data-act="reset-mod"${s.completed === 0 && s.saved === 0 ? ' disabled' : ''}>Reset ${esc(label)}</button>
      </div>
    `;
    const btn = bar.querySelector('[data-act="reset-mod"]');
    btn.addEventListener('click', () => {
      confirmInline(btn, 'Reset all saved progress for ' + label + '?', () => {
        resetModuleProgress(mod);
        // Re-render current module if mounted
        initialized.delete(mod);
        const fnMap = { reading: initReading, listening: initListening, writing: initWriting, speaking: initSpeaking };
        if (fnMap[mod]) fnMap[mod]();
      });
    });
    el.appendChild(bar);
  }

  function refreshModuleSummary() {
    if (currentModule) renderModuleSummary(currentModule, 'pte-mod-summary');
  }

  // ── Shared Shell (filters, bookmarks, hint toggle, keyboard nav) ───────────
  function mountShell(mountId, opts) {
    const host = document.getElementById(mountId);
    if (!host) return null;
    const items = opts.items || [];
    if (!items.length) return null;

    const mod = opts.mod || currentModule || 'reading';
    const taskKey = opts.taskKey || (mod + ':' + mountId);
    const hasDifficulty = items.some(it => it && it.difficulty);
    const diffs = ['All', 'Core', 'Standard', 'Challenge'].filter(d => d === 'All' || items.some(it => it && it.difficulty === d));
    const itemIds = getTaskItemIds(mod, taskKey, items);

    let filterMode = 'All';
    let currentOrigIdx = 0;

    host.innerHTML = '';
    const shell = document.createElement('div');
    shell.className = 'pte-prac-shell';
    shell.setAttribute('data-task', taskKey);

    shell.innerHTML = `
      <div class="pte-prac-top">
        <div>
          <h3 class="pte-prac-heading">${esc(opts.title || 'Practice Questions')}</h3>
          <div class="pte-prac-meta" data-slot="meta"></div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="pte-prac-btn pte-prac-btn-sm" data-act="hint" style="display:none">Strategy Hint</button>
          <button type="button" class="pte-prac-btn pte-prac-btn-sm" data-act="save">Save</button>
        </div>
      </div>
      <div class="pte-prac-toolbar" style="${hasDifficulty ? '' : 'justify-content:flex-end;'}">
        ${hasDifficulty ? `<div class="pte-prac-filters" data-slot="filters"></div>` : ''}
        <div class="pte-prac-meta" data-slot="count"></div>
      </div>
      <div class="pte-prac-nav-strip">
        <div class="pte-prac-nums" data-slot="nums"></div>
        <div style="display:flex;gap:6px;">
          <button type="button" class="pte-prac-btn pte-prac-btn-sm" data-act="prev">← Prev</button>
          <button type="button" class="pte-prac-btn pte-prac-btn-sm" data-act="next">Next →</button>
        </div>
      </div>
      <div class="pte-prac-hint-box" data-slot="hint" style="display:none"></div>
      <div data-slot="body"></div>
    `;
    host.appendChild(shell);

    const metaEl = shell.querySelector('[data-slot="meta"]');
    const filtersEl = shell.querySelector('[data-slot="filters"]');
    const countEl = shell.querySelector('[data-slot="count"]');
    const numsEl = shell.querySelector('[data-slot="nums"]');
    const hintBox = shell.querySelector('[data-slot="hint"]');
    const hintBtn = shell.querySelector('[data-act="hint"]');
    const saveBtn = shell.querySelector('[data-act="save"]');
    const prevBtn = shell.querySelector('[data-act="prev"]');
    const nextBtn = shell.querySelector('[data-act="next"]');
    const bodyEl = shell.querySelector('[data-slot="body"]');

    function getFilteredIndices() {
      const store = loadStore();
      const out = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const rec = store[getItemKey(taskKey, itemIds[i])];
        if (filterMode === 'Saved') {
          if (rec && rec.bookmarked) out.push(i);
        } else if (filterMode === 'All' || !hasDifficulty) {
          out.push(i);
        } else if (it && it.difficulty === filterMode) {
          out.push(i);
        }
      }
      return out;
    }

    function renderFilters() {
      if (!filtersEl) return;
      const modes = diffs.concat(['Saved']);
      filtersEl.innerHTML = modes.map(m =>
        `<button type="button" class="pte-prac-filter-btn${filterMode === m ? ' active' : ''}" data-filter="${esc(m)}">${esc(m)}</button>`
      ).join('');
      filtersEl.querySelectorAll('[data-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
          filterMode = btn.dataset.filter;
          const visible = getFilteredIndices();
          if (visible.length && !visible.includes(currentOrigIdx)) {
            currentOrigIdx = visible[0];
          }
          renderCurrent();
        });
      });
    }

    function renderNums(visible) {
      const store = loadStore();
      numsEl.innerHTML = visible.map(origIdx => {
        const rec = store[getItemKey(taskKey, itemIds[origIdx])];
        let stCls = '';
        if (rec && rec.attempted) {
          const p = typeof rec.bestPct === 'number' ? rec.bestPct : 100;
          stCls = p >= 80 ? ' st-good' : (p >= 50 ? ' st-mid' : ' st-low');
        }
        const star = rec && rec.bookmarked ? '<span class="pte-prac-num-star" title="Saved">★</span>' : '';
        return `<button type="button" class="pte-prac-num${origIdx === currentOrigIdx ? ' active' : ''}${stCls}" data-orig="${origIdx}">${origIdx + 1}${star}</button>`;
      }).join('');
      numsEl.querySelectorAll('[data-orig]').forEach(btn => {
        btn.addEventListener('click', () => {
          currentOrigIdx = parseInt(btn.dataset.orig, 10);
          renderCurrent();
        });
      });
    }

    function renderCurrent() {
      stopAllSpeech();
      const visible = getFilteredIndices();
      renderFilters();
      renderNums(visible);

      if (!visible.length) {
        countEl.textContent = '0 matching items';
        metaEl.textContent = filterMode === 'Saved' ? 'No saved items yet — click Save on any question.' : 'No items match this filter.';
        hintBtn.style.display = 'none';
        hintBox.style.display = 'none';
        saveBtn.style.display = 'none';
        prevBtn.disabled = true;
        nextBtn.disabled = true;
        bodyEl.innerHTML = `<div class="pte-prac-empty">No questions in <strong>${esc(filterMode)}</strong> yet. Switch back to <strong>All</strong> to continue practising.</div>`;
        return;
      }

      if (!visible.includes(currentOrigIdx)) currentOrigIdx = visible[0];
      const pos = visible.indexOf(currentOrigIdx);
      const item = items[currentOrigIdx];
      const itemId = itemIds[currentOrigIdx];
      const rec = getRecord(taskKey, itemId);

      saveBtn.style.display = '';
      const isSaved = !!(rec && rec.bookmarked);
      saveBtn.textContent = isSaved ? '★ Saved' : '☆ Save';
      saveBtn.className = 'pte-prac-btn pte-prac-btn-sm' + (isSaved ? ' pte-prac-btn-saved' : '');

      const metaParts = [];
      if (item && item.difficulty) metaParts.push(esc(item.difficulty));
      if (item && item.topic) metaParts.push(esc(item.topic));
      if (item && item.category) metaParts.push(esc(item.category));
      if (item && item.register) metaParts.push(esc(item.register));
      if (item && item.type) metaParts.push(esc(item.type));
      if (item && item.questionType) metaParts.push(esc(item.questionType));
      if (opts.metaExtra) {
        const extra = opts.metaExtra(item, currentOrigIdx);
        if (extra) metaParts.push(esc(extra));
      }
      if (rec && rec.attempted && typeof rec.bestPct === 'number') {
        metaParts.push('Best ' + rec.bestPct + '%');
      }
      metaEl.innerHTML = metaParts.join(' · ') || 'Interactive exam practice';
      countEl.textContent = `Item ${pos + 1} of ${visible.length}`;

      const tip = (item && item.tip) ? item.tip : (opts.defaultTip || '');
      if (tip) {
        hintBtn.style.display = '';
        hintBtn.textContent = 'Strategy Hint';
        hintBox.style.display = 'none';
        hintBox.textContent = tip;
      } else {
        hintBtn.style.display = 'none';
        hintBox.style.display = 'none';
      }

      prevBtn.disabled = pos <= 0;
      nextBtn.disabled = pos >= visible.length - 1;
      bodyEl.innerHTML = '';

      const api = {
        itemId,
        taskKey,
        markDone: (score, maxScore) => {
          recordAttempt(taskKey, itemId, score, maxScore);
          renderNums(getFilteredIndices());
          // Update best% inline
          const updated = getRecord(taskKey, itemId);
          if (updated && updated.attempted && typeof updated.bestPct === 'number') {
            const parts = metaParts.filter(p => !p.startsWith('Best '));
            parts.push('Best ' + updated.bestPct + '%');
            metaEl.innerHTML = parts.join(' · ');
          }
        }
      };

      opts.renderItem(bodyEl, item, currentOrigIdx, api);
    }

    hintBtn.addEventListener('click', () => {
      const open = hintBox.style.display !== 'none';
      hintBox.style.display = open ? 'none' : 'block';
      hintBtn.textContent = open ? 'Strategy Hint' : 'Hide Hint';
    });
    saveBtn.addEventListener('click', () => {
      const nowSaved = toggleBookmark(taskKey, itemIds[currentOrigIdx]);
      saveBtn.textContent = nowSaved ? '★ Saved' : '☆ Save';
      saveBtn.className = 'pte-prac-btn pte-prac-btn-sm' + (nowSaved ? ' pte-prac-btn-saved' : '');
      renderNums(getFilteredIndices());
    });
    prevBtn.addEventListener('click', () => {
      const vis = getFilteredIndices();
      const pos = vis.indexOf(currentOrigIdx);
      if (pos > 0) { currentOrigIdx = vis[pos - 1]; renderCurrent(); }
    });
    nextBtn.addEventListener('click', () => {
      const vis = getFilteredIndices();
      const pos = vis.indexOf(currentOrigIdx);
      if (pos >= 0 && pos < vis.length - 1) { currentOrigIdx = vis[pos + 1]; renderCurrent(); }
    });

    shell.addEventListener('keydown', e => {
      if (e.altKey && e.key === 'ArrowLeft' && !prevBtn.disabled) {
        e.preventDefault();
        prevBtn.click();
      } else if (e.altKey && e.key === 'ArrowRight' && !nextBtn.disabled) {
        e.preventDefault();
        nextBtn.click();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const primary = bodyEl.querySelector('[data-primary="1"]');
        if (primary && !primary.disabled) {
          e.preventDefault();
          primary.click();
        }
      }
    });

    renderCurrent();
    return shell;
  }

  // ── Upgraded Audio Bar (Speed, Accent/Voice, Real Progress Bar, Exam Mode) ──
  function createAudioBar(textOrFn, opts) {
    opts = opts || {};
    const bar = document.createElement('div');
    bar.className = 'pte-prac-audio';
    const hasTTS = typeof window !== 'undefined' && 'speechSynthesis' in window;

    let playedOnce = false;
    let examMode = false;
    let progTimer = null;
    let playStartMs = 0;
    let estDurationMs = 4000;

    bar.innerHTML = `
      <div class="pte-prac-audio-row">
        <button type="button" class="pte-prac-btn pte-prac-btn-primary pte-prac-btn-sm" data-act="play">▶ ${esc(opts.playLabel || 'Play Audio')}</button>
        <button type="button" class="pte-prac-btn pte-prac-btn-sm" data-act="stop">Stop</button>
        <select class="pte-prac-audio-select" data-act="speed" aria-label="Playback speed">
          <option value="0.8">0.8× Slow</option>
          <option value="1">1.0× Normal</option>
          <option value="1.15">1.15× Exam pace</option>
        </select>
        <select class="pte-prac-audio-select" data-act="voice" aria-label="Accent or voice"></select>
        <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#475569;cursor:pointer;">
          <input type="checkbox" data-act="exam" style="accent-color:#0f172a;"> Play once
        </label>
      </div>
      <div class="pte-prac-audio-track"><div class="pte-prac-audio-fill" data-slot="fill"></div></div>
      <div class="pte-prac-audio-note" data-slot="note">${hasTTS ? 'Uses your browser voice synthesizer — choose accent or speed above.' : 'Browser speech playback is unavailable. Use Show Transcript below.'}</div>
    `;

    const playBtn = bar.querySelector('[data-act="play"]');
    const stopBtn = bar.querySelector('[data-act="stop"]');
    const speedSel = bar.querySelector('[data-act="speed"]');
    const voiceSel = bar.querySelector('[data-act="voice"]');
    const examChk = bar.querySelector('[data-act="exam"]');
    const fillEl = bar.querySelector('[data-slot="fill"]');
    const noteEl = bar.querySelector('[data-slot="note"]');

    speedSel.value = String(selectedSpeed);

    function populateVoices() {
      const voices = getEnglishVoices();
      if (!voices.length) {
        voiceSel.innerHTML = '<option value="">Default voice</option>';
        voiceSel.disabled = true;
        return;
      }
      voiceSel.disabled = false;
      voiceSel.innerHTML = voices.map(v => {
        const clean = v.name.replace(/Google\s+/i, '').slice(0, 26);
        return `<option value="${esc(v.voiceURI)}">${esc(clean)} (${esc(v.lang)})</option>`;
      }).join('');
      const chosen = pickVoice();
      if (chosen) voiceSel.value = chosen.voiceURI;
    }
    populateVoices();
    if (hasTTS && typeof window.speechSynthesis.addEventListener === 'function') {
      const onVoices = () => populateVoices();
      window.speechSynthesis.addEventListener('voiceschanged', onVoices);
      activeCleanups.add(() => window.speechSynthesis.removeEventListener('voiceschanged', onVoices));
    }

    speedSel.addEventListener('change', () => { selectedSpeed = parseFloat(speedSel.value) || 1.0; });
    voiceSel.addEventListener('change', () => { selectedVoiceURI = voiceSel.value; });
    examChk.addEventListener('change', () => {
      examMode = examChk.checked;
      playBtn.disabled = examMode && playedOnce;
    });

    function clearProg(done) {
      if (progTimer) { clearSafeTimer(progTimer); progTimer = null; }
      fillEl.style.width = done ? '100%' : '0%';
    }

    function startProg(words, rate) {
      clearProg(false);
      // Average speaking rate ~150 wpm scaled by selected rate
      estDurationMs = Math.max(1600, Math.round((Math.max(3, words) / (2.45 * rate)) * 1000));
      playStartMs = Date.now();
      progTimer = safeTimer(() => {
        const pct = Math.min(97, Math.round(((Date.now() - playStartMs) / estDurationMs) * 100));
        fillEl.style.width = pct + '%';
      }, 120, 'interval');
    }

    stopBtn.addEventListener('click', () => {
      stopAllSpeech();
      clearProg(false);
      noteEl.textContent = 'Playback stopped.';
      if (typeof opts.onStop === 'function') opts.onStop();
    });

    playBtn.addEventListener('click', () => {
      if (examMode && playedOnce) return;
      if (!hasTTS) {
        noteEl.textContent = 'Browser TTS unavailable — open the transcript to read.';
        return;
      }
      stopAllSpeech();
      const token = ++currentSpeechToken;
      const rate = parseFloat(speedSel.value) || 1.0;
      const voice = pickVoice();

      if (typeof textOrFn === 'function') {
        textOrFn({
          token,
          rate,
          voice,
          isCancelled: () => token !== currentSpeechToken,
          setStatus: msg => { noteEl.textContent = msg; },
          startProgress: (w, r) => startProg(w, r || rate),
          finish: () => {
            clearProg(true);
            playedOnce = true;
            if (examMode) playBtn.disabled = true;
            if (typeof opts.onEnd === 'function') opts.onEnd();
          }
        });
        return;
      }

      const utterText = String(textOrFn || '');
      const u = new SpeechSynthesisUtterance(utterText);
      u.rate = rate;
      if (voice) { u.voice = voice; u.lang = voice.lang; }
      else { u.lang = 'en-GB'; }
      startProg(countWords(utterText), rate);
      noteEl.textContent = 'Playing audio…';

      u.onend = () => {
        if (token !== currentSpeechToken) return;
        if (opts.beepAtEnd) {
          noteEl.textContent = 'BEEP — select the missing final word!';
          playBeep(880, 0.38);
        } else {
          noteEl.textContent = 'Playback complete.';
        }
        clearProg(true);
        playedOnce = true;
        if (examMode) playBtn.disabled = true;
        if (typeof opts.onEnd === 'function') opts.onEnd();
      };
      u.onerror = () => {
        if (token !== currentSpeechToken) return;
        clearProg(false);
        noteEl.textContent = 'Could not play audio in this browser — use Show Transcript.';
      };
      try {
        window.speechSynthesis.speak(u);
      } catch (_) {
        clearProg(false);
        noteEl.textContent = 'Audio playback blocked — try again or open Transcript.';
      }
    });

    return bar;
  }

  // ── Upgraded Recorder Widget (Real Mic Level, Pacing Strip, WPM, SpeechRec) ──
  function createRecorderWidget(opts) {
    opts = opts || {};
    const prepSec = typeof opts.prepSec === 'number' ? opts.prepSec : 0;
    const recSec = typeof opts.recSec === 'number' ? opts.recSec : 40;
    const matchText = opts.matchText || '';
    const milestones = Array.isArray(opts.milestones) ? opts.milestones : [];

    const wrap = document.createElement('div');
    wrap.className = 'pte-prac-rec';

    const paceHtml = milestones.length
      ? `<div class="pte-prac-pace" data-slot="pace">${milestones.map((m, i) =>
          `<span class="pte-prac-pace-step" data-idx="${i}">${m.start}–${m.end}s ${esc(m.label)}</span>`
        ).join('')}</div>`
      : '';

    wrap.innerHTML = `
      <div class="pte-prac-rec-head">
        <div>
          <div class="pte-prac-rec-phase" data-slot="phase">Ready — ${prepSec > 0 ? prepSec + 's prep, then ' : ''}${recSec}s record</div>
          <div class="pte-prac-meta" data-slot="sub">${esc(opts.subtitle || 'Browser mic recording stays locally on your device.')}</div>
        </div>
        <div class="pte-prac-rec-time" data-slot="timer">${formatMMSS(prepSec > 0 ? prepSec : recSec)}</div>
      </div>
      <div class="pte-prac-level-wrap" title="Live microphone energy" style="display:none" data-slot="levelWrap">
        <div class="pte-prac-level-fill" data-slot="levelFill"></div>
      </div>
      ${paceHtml}
      <div class="pte-prac-actions" style="margin-top:10px;">
        <button type="button" class="pte-prac-btn pte-prac-btn-primary pte-prac-btn-sm" data-act="start">● Start Practice</button>
        <button type="button" class="pte-prac-btn pte-prac-btn-sm" data-act="stop" disabled>Stop</button>
        <button type="button" class="pte-prac-btn pte-prac-btn-sm" data-act="reset">Reset</button>
      </div>
      <div data-slot="out" style="margin-top:10px;"></div>
    `;

    const phaseEl = wrap.querySelector('[data-slot="phase"]');
    const timerEl = wrap.querySelector('[data-slot="timer"]');
    const levelWrap = wrap.querySelector('[data-slot="levelWrap"]');
    const levelFill = wrap.querySelector('[data-slot="levelFill"]');
    const paceSteps = wrap.querySelectorAll('.pte-prac-pace-step');
    const outEl = wrap.querySelector('[data-slot="out"]');
    const startBtn = wrap.querySelector('[data-act="start"]');
    const stopBtn = wrap.querySelector('[data-act="stop"]');
    const resetBtn = wrap.querySelector('[data-act="reset"]');

    let phaseTimer = null;
    let levelRaf = null;
    let mediaStream = null;
    let mediaRecorder = null;
    let analyser = null;
    let recognition = null;
    let audioChunks = [];
    let liveTranscript = '';
    let recStartMs = 0;
    let currentObjUrl = '';
    let activePhase = 'idle';

    function updatePace(elapsedSec) {
      if (!milestones.length) return;
      milestones.forEach((m, i) => {
        const el = paceSteps[i];
        if (!el) return;
        const on = elapsedSec >= m.start && elapsedSec < m.end;
        el.classList.toggle('active', on);
      });
    }

    function stopHardware() {
      if (phaseTimer) { clearSafeTimer(phaseTimer); phaseTimer = null; }
      if (levelRaf) { cancelAnimationFrame(levelRaf); levelRaf = null; }
      levelWrap.style.display = 'none';
      levelFill.style.width = '0%';
      if (recognition) {
        try { recognition.onend = null; recognition.stop(); } catch (_) {}
        recognition = null;
      }
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        try { mediaRecorder.stop(); } catch (_) {}
      }
      if (mediaStream) {
        mediaStream.getTracks().forEach(t => { try { t.stop(); } catch (_) {} });
        mediaStream = null;
      }
      analyser = null;
    }

    function cleanup() {
      stopHardware();
      if (currentObjUrl) {
        try { URL.revokeObjectURL(currentObjUrl); } catch (_) {}
        currentObjUrl = '';
      }
    }
    activeCleanups.add(cleanup);

    function renderResult(elapsedSec) {
      let html = '';
      if (currentObjUrl) {
        html += `<div style="margin-bottom:8px;"><audio controls src="${esc(currentObjUrl)}" style="width:100%;height:36px;"></audio></div>`;
      }
      const cleanTrans = liveTranscript.trim();
      if (matchText && cleanTrans) {
        const diff = computeWordDiff(matchText, cleanTrans);
        const pct = diff.total ? Math.round((diff.hits / diff.total) * 100) : 0;
        const wpm = elapsedSec >= 2 ? Math.round((diff.user.length / (elapsedSec / 60))) : null;
        let wpmNote = '';
        if (wpm !== null) {
          const optimal = opts.idealWpm && wpm >= opts.idealWpm[0] && wpm <= opts.idealWpm[1];
          const wpmCls = optimal ? 'st-ok' : (opts.idealWpm ? 'st-warn' : '');
          wpmNote = `<div class="pte-prac-stat ${wpmCls}"><div class="pte-prac-stat-k">Est. pace</div><div class="pte-prac-stat-v">${wpm} WPM${opts.idealWpm ? (optimal ? ' · Optimal' : ' · Target ' + opts.idealWpm[0] + '–' + opts.idealWpm[1]) : ''}</div></div>`;
        }
        const wordsHtml = diff.target.map((w, i) =>
          diff.matchedTarget.has(i)
            ? `<span class="pte-prac-diff-ok">${esc(w)}</span>`
            : `<span class="pte-prac-diff-miss">${esc(w)}</span>`
        ).join(' ');
        html += `
          <div class="pte-prac-meters">
            <div class="pte-prac-stat ${pct >= 80 ? 'st-ok' : (pct >= 55 ? 'st-warn' : 'st-bad')}">
              <div class="pte-prac-stat-k">Recognised word match</div>
              <div class="pte-prac-stat-v">${diff.hits} / ${diff.total} (${pct}%)</div>
            </div>
            <div class="pte-prac-stat"><div class="pte-prac-stat-k">Duration</div><div class="pte-prac-stat-v">${Math.round(elapsedSec)}s</div></div>
            ${wpmNote}
          </div>
          <div class="pte-prac-panel">
            <h4>Live speech match (browser SpeechRecognition)</h4>
            <div style="line-height:1.9;">${wordsHtml}</div>
            <div class="pte-prac-meta" style="margin-top:6px;">Transcript heard: "${esc(cleanTrans)}"</div>
          </div>
        `;
        if (typeof opts.onResult === 'function') opts.onResult(diff.hits, diff.total);
      } else if (cleanTrans) {
        const wCount = countWords(cleanTrans);
        const wpm = elapsedSec >= 2 ? Math.round((wCount / (elapsedSec / 60))) : null;
        html += `
          <div class="pte-prac-panel">
            <h4>Recorded speech transcript (${wCount} words${wpm ? ' · ~' + wpm + ' WPM' : ''})</h4>
            <div>${esc(cleanTrans)}</div>
          </div>
        `;
        if (typeof opts.onResult === 'function') opts.onResult(1, 1);
      } else if (currentObjUrl) {
        html += `<div class="pte-prac-meta">Recording ready above (${Math.round(elapsedSec)}s). SpeechRecognition is optional and not active in this browser.</div>`;
        if (typeof opts.onResult === 'function') opts.onResult(1, 1);
      }
      outEl.innerHTML = html;
    }

    function beginRecording() {
      activePhase = 'record';
      playBeep(740, 0.2);
      audioChunks = [];
      liveTranscript = '';
      recStartMs = Date.now();
      let left = recSec;
      phaseEl.textContent = 'Recording — speak clearly';
      timerEl.textContent = formatMMSS(left);
      updatePace(0);
      stopBtn.disabled = false;

      // Start SpeechRecognition if available
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        try {
          recognition = new SR();
          recognition.lang = 'en-GB';
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.onresult = ev => {
            let finalText = '';
            let interim = '';
            for (let i = 0; i < ev.results.length; i++) {
              const r = ev.results[i];
              if (r.isFinal) finalText += r[0].transcript + ' ';
              else interim += r[0].transcript;
            }
            liveTranscript = (finalText + interim).trim();
          };
          recognition.start();
        } catch (_) { recognition = null; }
      }

      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
          if (activePhase !== 'record') {
            stream.getTracks().forEach(t => t.stop());
            return;
          }
          mediaStream = stream;
          // Real Web Audio AnalyserNode mic energy bar
          const ctx = getAudioCtx();
          if (ctx) {
            try {
              if (ctx.state === 'suspended') ctx.resume().catch(() => {});
              const src = ctx.createMediaStreamSource(stream);
              analyser = ctx.createAnalyser();
              analyser.fftSize = 256;
              src.connect(analyser);
              const data = new Uint8Array(analyser.frequencyBinCount);
              levelWrap.style.display = 'block';
              const tickLevel = () => {
                if (!analyser || activePhase !== 'record') return;
                analyser.getByteTimeDomainData(data);
                let sum = 0;
                for (let i = 0; i < data.length; i++) {
                  const v = (data[i] - 128) / 128;
                  sum += v * v;
                }
                const rms = Math.sqrt(sum / data.length);
                const pct = Math.min(100, Math.round(rms * 280));
                levelFill.style.width = pct + '%';
                levelFill.style.background = pct > 75 ? '#d97706' : '#16a34a';
                levelRaf = requestAnimationFrame(tickLevel);
              };
              levelRaf = requestAnimationFrame(tickLevel);
            } catch (_) { analyser = null; }
          }

          if (typeof MediaRecorder !== 'undefined') {
            try {
              mediaRecorder = new MediaRecorder(stream);
              mediaRecorder.ondataavailable = ev => {
                if (ev.data && ev.data.size > 0) audioChunks.push(ev.data);
              };
              mediaRecorder.onstop = () => {
                if (audioChunks.length) {
                  if (currentObjUrl) { try { URL.revokeObjectURL(currentObjUrl); } catch (_) {} }
                  currentObjUrl = URL.createObjectURL(new Blob(audioChunks, { type: mediaRecorder.mimeType || 'audio/webm' }));
                }
                renderResult(Math.max(0.5, (Date.now() - recStartMs) / 1000));
              };
              mediaRecorder.start();
            } catch (_) { mediaRecorder = null; }
          }
        }).catch(() => {
          phaseEl.textContent = 'Mic blocked — timer & SpeechRecognition only';
        });
      }

      phaseTimer = safeTimer(() => {
        left--;
        const elapsed = recSec - left;
        timerEl.textContent = formatMMSS(left);
        updatePace(elapsed);
        if (left <= 0) finishRecording();
      }, 1000, 'interval');
    }

    function finishRecording() {
      if (activePhase === 'idle' || activePhase === 'done') return;
      const elapsed = recStartMs ? Math.max(0.5, (Date.now() - recStartMs) / 1000) : 0;
      const hadRecorder = mediaRecorder && mediaRecorder.state !== 'inactive';
      activePhase = 'done';
      startBtn.disabled = false;
      stopBtn.disabled = true;
      phaseEl.textContent = 'Complete — review your recording below';
      updatePace(-1);
      stopHardware();
      if (!hadRecorder) renderResult(elapsed);
    }

    startBtn.addEventListener('click', () => {
      outEl.innerHTML = '';
      startBtn.disabled = true;
      if (prepSec > 0) {
        activePhase = 'prep';
        stopBtn.disabled = false;
        let left = prepSec;
        phaseEl.textContent = 'Preparation time — plan your answer';
        timerEl.textContent = formatMMSS(left);
        phaseTimer = safeTimer(() => {
          left--;
          timerEl.textContent = formatMMSS(left);
          if (left <= 0) {
            clearSafeTimer(phaseTimer);
            phaseTimer = null;
            beginRecording();
          }
        }, 1000, 'interval');
      } else {
        beginRecording();
      }
    });

    stopBtn.addEventListener('click', () => {
      if (activePhase === 'prep') {
        clearSafeTimer(phaseTimer);
        phaseTimer = null;
        beginRecording();
      } else {
        finishRecording();
      }
    });

    resetBtn.addEventListener('click', () => {
      activePhase = 'idle';
      cleanup();
      outEl.innerHTML = '';
      startBtn.disabled = false;
      stopBtn.disabled = true;
      phaseEl.textContent = `Ready — ${prepSec > 0 ? prepSec + 's prep, then ' : ''}${recSec}s record`;
      timerEl.textContent = formatMMSS(prepSec > 0 ? prepSec : recSec);
      updatePace(-1);
    });

    return wrap;
  }

  function renderChecklist(items) {
    const box = document.createElement('div');
    box.className = 'pte-prac-panel';
    box.innerHTML = `<h4>Self-review checklist</h4><div class="pte-prac-check-list">${
      (items || []).map(txt =>
        `<label class="pte-prac-check-row"><input type="checkbox"> <span>${esc(txt)}</span></label>`
      ).join('')
    }</div>`;
    return box;
  }

  // ── READING TASKS ──────────────────────────────────────────────────────────
  function renderRwFib(body, item, _idx, api) {
    const blanks = item.parts.filter(p => typeof p === 'object');
    let showPos = false;
    const pDiv = document.createElement('div');
    pDiv.className = 'pte-prac-passage';
    const selects = [];

    item.parts.forEach(part => {
      if (typeof part === 'string') {
        pDiv.appendChild(document.createTextNode(part));
      } else {
        const sel = document.createElement('select');
        sel.className = 'pte-prac-select';
        sel.setAttribute('aria-label', 'Blank ' + (part.id + 1));
        sel.innerHTML = `<option value="">— Select —</option>` + part.options.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
        selects.push({ sel, blank: part });
        pDiv.appendChild(sel);
        if (part.pos) {
          const hint = document.createElement('span');
          hint.className = 'pte-prac-pos-hint';
          hint.textContent = '(' + part.pos + ')';
          hint.style.display = 'none';
          hint.dataset.pos = '1';
          pDiv.appendChild(hint);
        }
      }
    });

    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn pte-prac-btn-primary" data-primary="1" data-act="check">Check Answers</button>
      <button type="button" class="pte-prac-btn" data-act="pos">Show Grammar Hints</button>
      <button type="button" class="pte-prac-btn" data-act="reset">Reset</button>
    `;
    const res = document.createElement('div');
    body.append(pDiv, actions, res);

    actions.querySelector('[data-act="pos"]').addEventListener('click', ev => {
      showPos = !showPos;
      pDiv.querySelectorAll('[data-pos="1"]').forEach(el => { el.style.display = showPos ? 'inline' : 'none'; });
      ev.currentTarget.textContent = showPos ? 'Hide Grammar Hints' : 'Show Grammar Hints';
    });

    actions.querySelector('[data-act="reset"]').addEventListener('click', () => {
      selects.forEach(s => { s.sel.value = ''; s.sel.className = 'pte-prac-select'; });
      res.innerHTML = '';
    });

    actions.querySelector('[data-act="check"]').addEventListener('click', () => {
      let ok = 0;
      const rows = selects.map((s, i) => {
        const picked = s.sel.value;
        const hit = picked === s.blank.answer;
        if (hit) ok++;
        s.sel.className = 'pte-prac-select ' + (hit ? 'is-ok' : 'is-bad');
        return `<li><strong>Blank ${i + 1} (${esc(s.blank.pos || 'word')}):</strong> ${hit ? 'Correct — ' : 'Answer: '}<strong>${esc(s.blank.answer)}</strong>. ${esc(s.blank.explain || '')}</li>`;
      }).join('');
      const cls = ok === blanks.length ? 'is-ok' : (ok >= Math.ceil(blanks.length / 2) ? 'is-warn' : 'is-bad');
      res.innerHTML = `<div class="pte-prac-panel ${cls}"><h4>Score: ${ok} / ${blanks.length} (${Math.round((ok / blanks.length) * 100)}%)</h4><ul class="pte-prac-list">${rows}</ul></div>`;
      api.markDone(ok, blanks.length);
    });
  }

  function renderRfib(body, item, _idx, api) {
    const blanks = item.parts.filter(p => typeof p === 'object');
    const filled = new Map();
    let activeBlank = 0;
    let pickedPoolWord = null;
    let showPos = false;

    const poolDiv = document.createElement('div');
    poolDiv.className = 'pte-prac-pool';
    const pDiv = document.createElement('div');
    pDiv.className = 'pte-prac-passage';
    const blankEls = [];
    const posEls = [];

    item.parts.forEach(part => {
      if (typeof part === 'string') {
        pDiv.appendChild(document.createTextNode(part));
      } else {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pte-prac-blank';
        b.dataset.bid = String(part.id);
        b.addEventListener('click', () => {
          if (pickedPoolWord) {
            filled.set(part.id, pickedPoolWord);
            pickedPoolWord = null;
            const nextEmpty = blanks.find(x => !filled.has(x.id));
            activeBlank = nextEmpty ? nextEmpty.id : part.id;
          } else if (filled.has(part.id) && activeBlank === part.id) {
            filled.delete(part.id);
          } else {
            activeBlank = part.id;
          }
          syncUI();
        });
        blankEls.push({ el: b, blank: part });
        pDiv.appendChild(b);
        if (part.pos) {
          const hint = document.createElement('span');
          hint.className = 'pte-prac-pos-hint';
          hint.textContent = '(' + part.pos + ')';
          hint.style.display = 'none';
          posEls.push(hint);
          pDiv.appendChild(hint);
        }
      }
    });

    function syncUI(checked) {
      const usedSet = new Set(filled.values());
      poolDiv.innerHTML = '';
      item.pool.forEach(w => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const used = usedSet.has(w);
        btn.className = 'pte-prac-bank-word' + (used ? ' is-used' : '') + (pickedPoolWord === w ? ' is-picked' : '');
        btn.disabled = used;
        btn.textContent = w;
        btn.addEventListener('click', () => {
          if (used) return;
          if (activeBlank !== null) {
            filled.set(activeBlank, w);
            pickedPoolWord = null;
            const nextEmpty = blanks.find(x => !filled.has(x.id));
            activeBlank = nextEmpty ? nextEmpty.id : null;
          } else {
            pickedPoolWord = pickedPoolWord === w ? null : w;
          }
          syncUI();
        });
        poolDiv.appendChild(btn);
      });

      blankEls.forEach(({ el, blank }) => {
        const val = filled.get(blank.id);
        let cls = 'pte-prac-blank';
        if (checked) cls += val === blank.answer ? ' is-ok' : ' is-bad';
        else if (val) cls += ' is-filled';
        else if (activeBlank === blank.id) cls += ' is-active';
        el.className = cls;
        el.textContent = val || `[ ${blank.id + 1} ]`;
      });
    }

    const help = document.createElement('div');
    help.className = 'pte-prac-meta';
    help.style.marginBottom = '8px';
    help.textContent = 'Click a blank (or word) to fill. Click a filled blank twice to return its word to the pool.';

    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn pte-prac-btn-primary" data-primary="1" data-act="check">Check Answers</button>
      <button type="button" class="pte-prac-btn" data-act="pos">Show Grammar Hints</button>
      <button type="button" class="pte-prac-btn" data-act="reset">Reset</button>
    `;
    const res = document.createElement('div');
    body.append(help, poolDiv, pDiv, actions, res);
    syncUI(false);

    actions.querySelector('[data-act="pos"]').addEventListener('click', ev => {
      showPos = !showPos;
      posEls.forEach(el => { el.style.display = showPos ? 'inline' : 'none'; });
      ev.currentTarget.textContent = showPos ? 'Hide Grammar Hints' : 'Show Grammar Hints';
    });

    actions.querySelector('[data-act="reset"]').addEventListener('click', () => {
      filled.clear();
      pickedPoolWord = null;
      activeBlank = 0;
      res.innerHTML = '';
      syncUI(false);
    });

    actions.querySelector('[data-act="check"]').addEventListener('click', () => {
      let ok = 0;
      const rows = blanks.map((b, i) => {
        const hit = filled.get(b.id) === b.answer;
        if (hit) ok++;
        return `<li><strong>Blank ${i + 1} (${esc(b.pos || 'word')}):</strong> ${hit ? 'Correct — ' : 'Answer: '}<strong>${esc(b.answer)}</strong>. ${esc(b.explain || '')}</li>`;
      }).join('');
      syncUI(true);
      const cls = ok === blanks.length ? 'is-ok' : (ok >= Math.ceil(blanks.length / 2) ? 'is-warn' : 'is-bad');
      res.innerHTML = `<div class="pte-prac-panel ${cls}"><h4>Score: ${ok} / ${blanks.length} (${Math.round((ok / blanks.length) * 100)}%)</h4><ul class="pte-prac-list">${rows}</ul></div>`;
      api.markDone(ok, blanks.length);
    });
  }

  function renderMcq(body, item, _idx, api, opts) {
    opts = opts || {};
    const isMulti = !!opts.multi;
    const isAudio = !!opts.audio;
    const selected = new Set();

    if (isAudio) {
      const aBar = createAudioBar(opts.audioText || item.transcript || '');
      body.appendChild(aBar);
    }

    if (opts.passage) {
      const pDiv = document.createElement('div');
      pDiv.className = 'pte-prac-passage';
      pDiv.textContent = opts.passage;
      body.appendChild(pDiv);
    }

    const qDiv = document.createElement('div');
    qDiv.className = 'pte-prac-prompt';
    qDiv.textContent = opts.question || item.question || '';
    body.appendChild(qDiv);

    const list = document.createElement('div');
    list.className = 'pte-prac-opts';
    const optRows = item.options.map(o => {
      const label = document.createElement('label');
      label.className = 'pte-prac-opt';
      const inp = document.createElement('input');
      inp.type = isMulti ? 'checkbox' : 'radio';
      inp.name = api.taskKey + '-' + api.itemId;
      inp.value = o.id;
      const bodySpan = document.createElement('div');
      bodySpan.className = 'pte-prac-opt-body';
      bodySpan.innerHTML = `<strong>${esc(o.id)}.</strong> ${esc(o.text)}<span class="pte-prac-opt-tag" data-slot="tag" style="display:none"></span><div class="pte-prac-opt-exp" data-slot="exp" style="display:none"></div>`;
      inp.addEventListener('change', () => {
        if (isMulti) {
          if (inp.checked) selected.add(o.id);
          else selected.delete(o.id);
        } else {
          selected.clear();
          if (inp.checked) selected.add(o.id);
          optRows.forEach(r => r.label.classList.remove('is-selected'));
        }
        label.classList.toggle('is-selected', inp.checked);
      });
      label.append(inp, bodySpan);
      list.appendChild(label);
      return { o, label, inp, tagEl: bodySpan.querySelector('[data-slot="tag"]'), expEl: bodySpan.querySelector('[data-slot="exp"]') };
    });
    body.appendChild(list);

    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn pte-prac-btn-primary" data-primary="1" data-act="check">Check Answer${isMulti ? 's' : ''}</button>
      ${isAudio ? '<button type="button" class="pte-prac-btn" data-act="trans">Show Transcript</button>' : ''}
      <button type="button" class="pte-prac-btn" data-act="reset">Reset</button>
    `;
    const transBox = document.createElement('div');
    transBox.style.display = 'none';
    if (isAudio) {
      transBox.innerHTML = `<div class="pte-prac-panel"><h4>Transcript</h4><div>${esc(item.transcript || opts.transcript || '')}</div></div>`;
    }
    const res = document.createElement('div');
    body.append(actions, transBox, res);

    if (isAudio) {
      actions.querySelector('[data-act="trans"]').addEventListener('click', ev => {
        const open = transBox.style.display !== 'none';
        transBox.style.display = open ? 'none' : 'block';
        ev.currentTarget.textContent = open ? 'Show Transcript' : 'Hide Transcript';
      });
    }

    actions.querySelector('[data-act="reset"]').addEventListener('click', () => {
      selected.clear();
      optRows.forEach(r => {
        r.inp.checked = false;
        r.label.className = 'pte-prac-opt';
        r.tagEl.style.display = 'none';
        r.expEl.style.display = 'none';
      });
      res.innerHTML = '';
    });

    actions.querySelector('[data-act="check"]').addEventListener('click', () => {
      let score = 0;
      let maxScore = 1;
      if (isMulti) {
        const correctOpts = item.options.filter(o => o.correct);
        maxScore = correctOpts.length;
        let raw = 0;
        let hits = 0;
        let wrong = 0;
        optRows.forEach(r => {
          const picked = selected.has(r.o.id);
          r.label.className = 'pte-prac-opt';
          if (r.o.correct && picked) { raw++; hits++; r.label.classList.add('is-ok'); }
          else if (!r.o.correct && picked) { raw--; wrong++; r.label.classList.add('is-bad'); }
          else if (r.o.correct && !picked) { r.label.classList.add('is-missed'); }
          if (r.o.tag) {
            r.tagEl.style.display = 'inline-block';
            r.tagEl.textContent = r.o.tag;
            r.tagEl.className = 'pte-prac-opt-tag ' + (r.o.correct ? 'tag-ok' : 'tag-bad');
          }
          if (r.o.explain) { r.expEl.style.display = 'block'; r.expEl.textContent = r.o.explain; }
        });
        score = Math.max(0, raw);
        const cls = score === maxScore ? 'is-ok' : (score > 0 ? 'is-warn' : 'is-bad');
        res.innerHTML = `<div class="pte-prac-panel ${cls}"><h4>Score: ${score} / ${maxScore} (floor 0 negative marking)</h4><div>${hits} correct (+${hits}) · ${wrong} incorrect (−${wrong}) → min score per item is 0.</div></div>`;
      } else {
        let hit = false;
        optRows.forEach(r => {
          const picked = selected.has(r.o.id);
          r.label.className = 'pte-prac-opt';
          if (r.o.correct) { r.label.classList.add('is-ok'); if (picked) hit = true; }
          else if (picked) r.label.classList.add('is-bad');
          if (r.o.tag) {
            r.tagEl.style.display = 'inline-block';
            r.tagEl.textContent = r.o.tag;
            r.tagEl.className = 'pte-prac-opt-tag ' + (r.o.correct ? 'tag-ok' : 'tag-bad');
          }
          if (r.o.explain) { r.expEl.style.display = 'block'; r.expEl.textContent = r.o.explain; }
        });
        score = hit ? 1 : 0;
        res.innerHTML = `<div class="pte-prac-panel ${hit ? 'is-ok' : 'is-bad'}"><h4>${hit ? 'Correct (1 / 1)' : 'Incorrect (0 / 1)'}</h4><div>Review each option’s distractor tag above to sharpen elimination speed.</div></div>`;
      }
      api.markDone(score, maxScore);
    });
  }

  function renderRop(body, item, _idx, api) {
    const correctIds = item.blocks.map(b => b.id);
    let order = shuffleDifferent(item.blocks);
    let dragIdx = null;

    const list = document.createElement('div');
    list.className = 'pte-prac-rop-list';

    function draw(pairStates) {
      list.innerHTML = '';
      order.forEach((b, i) => {
        const row = document.createElement('div');
        row.className = 'pte-prac-rop-row' + (pairStates && pairStates[i] ? ' ' + pairStates[i] : '');
        row.draggable = true;
        row.innerHTML = `
          <span class="pte-prac-rop-badge">${esc(b.id)}</span>
          <div class="pte-prac-rop-text">${esc(b.text)}</div>
          <div class="pte-prac-rop-ctrls">
            <button type="button" class="pte-prac-rop-move" data-dir="-1" aria-label="Move up"${i === 0 ? ' disabled' : ''}>▲</button>
            <button type="button" class="pte-prac-rop-move" data-dir="1" aria-label="Move down"${i === order.length - 1 ? ' disabled' : ''}>▼</button>
          </div>
        `;
        row.addEventListener('dragstart', () => { dragIdx = i; });
        row.addEventListener('dragover', ev => { ev.preventDefault(); row.classList.add('is-drag-over'); });
        row.addEventListener('dragleave', () => row.classList.remove('is-drag-over'));
        row.addEventListener('drop', ev => {
          ev.preventDefault();
          row.classList.remove('is-drag-over');
          if (dragIdx === null || dragIdx === i) return;
          const moved = order.splice(dragIdx, 1)[0];
          order.splice(i, 0, moved);
          dragIdx = null;
          draw();
        });
        row.querySelectorAll('.pte-prac-rop-move').forEach(btn => {
          btn.addEventListener('click', () => {
            const d = parseInt(btn.dataset.dir, 10);
            const ni = i + d;
            if (ni < 0 || ni >= order.length) return;
            const tmp = order[i];
            order[i] = order[ni];
            order[ni] = tmp;
            draw();
          });
        });
        list.appendChild(row);
      });
    }

    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn pte-prac-btn-primary" data-primary="1" data-act="check">Check Adjacent Pairs</button>
      <button type="button" class="pte-prac-btn" data-act="show">Show Correct Order</button>
      <button type="button" class="pte-prac-btn" data-act="reset">Shuffle Again</button>
    `;
    const res = document.createElement('div');
    body.append(list, actions, res);
    draw();

    actions.querySelector('[data-act="reset"]').addEventListener('click', () => {
      order = shuffleDifferent(item.blocks);
      res.innerHTML = '';
      draw();
    });

    actions.querySelector('[data-act="show"]').addEventListener('click', () => {
      order = item.blocks.slice();
      draw(order.map(() => 'is-pair-ok'));
      const expl = Object.keys(item.explain || {}).map(k =>
        `<li><strong>${esc(k[0])} → ${esc(k[1])}:</strong> ${esc(item.explain[k])}</li>`
      ).join('');
      res.innerHTML = `<div class="pte-prac-panel is-ok"><h4>Model order: ${esc(correctIds.join(' → '))}</h4><ul class="pte-prac-list">${expl}</ul></div>`;
    });

    actions.querySelector('[data-act="check"]').addEventListener('click', () => {
      const targetPairs = new Set();
      for (let i = 0; i < correctIds.length - 1; i++) targetPairs.add(correctIds[i] + correctIds[i + 1]);
      let okPairs = 0;
      const states = new Array(order.length).fill('');
      const rows = [];
      for (let i = 0; i < order.length - 1; i++) {
        const pair = order[i].id + order[i + 1].id;
        const hit = targetPairs.has(pair);
        if (hit) { okPairs++; states[i] = states[i] || 'is-pair-ok'; states[i + 1] = 'is-pair-ok'; }
        else { states[i] = 'is-pair-bad'; states[i + 1] = 'is-pair-bad'; }
        rows.push(`<li><strong>${esc(order[i].id)} → ${esc(order[i + 1].id)}:</strong> ${hit ? 'Correct pair!' : 'Not an adjacent pair in the original sequence.'}</li>`);
      }
      draw(states);
      const maxP = targetPairs.size;
      const expl = Object.keys(item.explain || {}).map(k =>
        `<li><strong>${esc(k[0])} → ${esc(k[1])}:</strong> ${esc(item.explain[k])}</li>`
      ).join('');
      const cls = okPairs === maxP ? 'is-ok' : (okPairs > 0 ? 'is-warn' : 'is-bad');
      res.innerHTML = `<div class="pte-prac-panel ${cls}"><h4>Adjacent Pair Score: ${okPairs} / ${maxP}</h4><ul class="pte-prac-list">${rows}</ul><h4 style="margin-top:10px;">Cohesion guide (${esc(correctIds.join(' → '))})</h4><ul class="pte-prac-list">${expl}</ul></div>`;
      api.markDone(okPairs, maxP);
    });
  }

  // ── LISTENING TASKS ────────────────────────────────────────────────────────
  function renderSst(body, item, _idx, api) {
    const aBar = createAudioBar(item.transcript);
    const notes = document.createElement('textarea');
    notes.className = 'pte-prac-textarea';
    notes.rows = 3;
    notes.placeholder = 'Scratchpad notes while listening (keywords, numbers, cause/effect)…';
    notes.style.marginBottom = '10px';

    const ta = document.createElement('textarea');
    ta.className = 'pte-prac-textarea';
    ta.rows = 4;
    ta.placeholder = 'Write your 50–70 word summary here…';

    const meters = document.createElement('div');
    meters.className = 'pte-prac-meters';
    function updateMeters() {
      const wc = countWords(ta.value);
      const cls = wc >= 50 && wc <= 70 ? 'st-ok' : (wc >= 40 && wc <= 80 ? 'st-warn' : (wc > 0 ? 'st-bad' : ''));
      meters.innerHTML = `
        <div class="pte-prac-stat ${cls}"><div class="pte-prac-stat-k">Word count (target 50–70)</div><div class="pte-prac-stat-v">${wc} words</div></div>
        <div class="pte-prac-stat"><div class="pte-prac-stat-k">Keywords checked</div><div class="pte-prac-stat-v">${(item.keywords || []).length} key ideas</div></div>
      `;
    }
    ta.addEventListener('input', updateMeters);
    updateMeters();

    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn pte-prac-btn-primary" data-primary="1" data-act="check">Check Summary</button>
      <button type="button" class="pte-prac-btn" data-act="outline">Show Note Outline</button>
      <button type="button" class="pte-prac-btn" data-act="trans">Show Transcript</button>
    `;
    const extra = document.createElement('div');
    const res = document.createElement('div');
    body.append(aBar, notes, ta, meters, actions, extra, res);

    actions.querySelector('[data-act="outline"]').addEventListener('click', ev => {
      const showing = extra.dataset.mode === 'outline';
      if (showing) { extra.innerHTML = ''; extra.dataset.mode = ''; ev.currentTarget.textContent = 'Show Note Outline'; return; }
      extra.dataset.mode = 'outline';
      extra.innerHTML = `<div class="pte-prac-panel"><h4>High-scoring note outline</h4><ul class="pte-prac-list">${(item.noteOutline || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
      ev.currentTarget.textContent = 'Hide Note Outline';
      actions.querySelector('[data-act="trans"]').textContent = 'Show Transcript';
    });

    actions.querySelector('[data-act="trans"]').addEventListener('click', ev => {
      const showing = extra.dataset.mode === 'trans';
      if (showing) { extra.innerHTML = ''; extra.dataset.mode = ''; ev.currentTarget.textContent = 'Show Transcript'; return; }
      extra.dataset.mode = 'trans';
      extra.innerHTML = `<div class="pte-prac-panel"><h4>Transcript</h4><div>${esc(item.transcript)}</div></div>`;
      ev.currentTarget.textContent = 'Hide Transcript';
      actions.querySelector('[data-act="outline"]').textContent = 'Show Note Outline';
    });

    actions.querySelector('[data-act="check"]').addEventListener('click', () => {
      const text = ta.value.trim();
      const wc = countWords(text);
      const low = text.toLowerCase();
      const kws = item.keywords || [];
      const hits = kws.filter(k => k.toLowerCase().split('/').some(alt => low.includes(alt.trim())));
      const misses = kws.filter(k => !hits.includes(k));
      const inRange = wc >= 50 && wc <= 70;
      const mix = detectSpellingMix(text);
      res.innerHTML = `
        <div class="pte-prac-panel ${inRange && hits.length >= Math.ceil(kws.length * 0.6) ? 'is-ok' : 'is-warn'}">
          <h4>Summary Check · ${wc}w (${inRange ? 'Form OK' : 'Outside 50–70w window'}) · Keywords ${hits.length}/${kws.length}</h4>
          <div><strong>Covered:</strong> ${hits.length ? esc(hits.join(', ')) : 'None detected'}</div>
          ${misses.length ? `<div><strong>Missed:</strong> ${esc(misses.join(', '))}</div>` : ''}
          ${mix.mixed ? `<div style="margin-top:4px;color:#b45309;"><strong>Spelling mix detected:</strong> UK (${esc(mix.uk.join(', '))}) + US (${esc(mix.us.join(', '))}). Pick one variety consistently.</div>` : ''}
          <h4 style="margin-top:10px;">Model summary (${countWords(item.model)}w)</h4>
          <div>${esc(item.model)}</div>
        </div>
      `;
      api.markDone(hits.length + (inRange ? 1 : 0), kws.length + 1);
    });
  }

  function renderLfib(body, item, _idx, api) {
    const aBar = createAudioBar(item.transcript);
    const pDiv = document.createElement('div');
    pDiv.className = 'pte-prac-passage';
    const inputs = [];

    item.parts.forEach(part => {
      if (typeof part === 'string') {
        pDiv.appendChild(document.createTextNode(part));
      } else {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'pte-prac-inline-input';
        inp.placeholder = '#' + (part.id + 1);
        inp.setAttribute('aria-label', 'Blank ' + (part.id + 1));
        inp.autocomplete = 'off';
        inp.spellcheck = false;
        inputs.push({ inp, blank: part });
        pDiv.appendChild(inp);
      }
    });

    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn pte-prac-btn-primary" data-primary="1" data-act="check">Check Spelling</button>
      <button type="button" class="pte-prac-btn" data-act="trans">Show Transcript</button>
      <button type="button" class="pte-prac-btn" data-act="reset">Reset</button>
    `;
    const transBox = document.createElement('div');
    transBox.style.display = 'none';
    transBox.innerHTML = `<div class="pte-prac-panel"><h4>Transcript</h4><div>${esc(item.transcript)}</div></div>`;
    const res = document.createElement('div');
    body.append(aBar, pDiv, actions, transBox, res);

    actions.querySelector('[data-act="trans"]').addEventListener('click', ev => {
      const open = transBox.style.display !== 'none';
      transBox.style.display = open ? 'none' : 'block';
      ev.currentTarget.textContent = open ? 'Show Transcript' : 'Hide Transcript';
    });

    actions.querySelector('[data-act="reset"]').addEventListener('click', () => {
      inputs.forEach(x => { x.inp.value = ''; x.inp.className = 'pte-prac-inline-input'; });
      res.innerHTML = '';
    });

    actions.querySelector('[data-act="check"]').addEventListener('click', () => {
      let ok = 0;
      const rows = inputs.map((x, i) => {
        const typed = x.inp.value.trim().toLowerCase();
        const ans = x.blank.answer.trim().toLowerCase();
        const exact = typed === ans;
        const dist = typed && !exact ? levenshtein(typed, ans) : 99;
        const close = !exact && typed && dist <= 2;
        if (exact) ok++;
        x.inp.className = 'pte-prac-inline-input ' + (exact ? 'is-ok' : (close ? 'is-close' : 'is-bad'));
        const plural = close && (typed + 's' === ans || ans + 's' === typed || typed + 'es' === ans || ans + 'es' === typed);
        let note = '';
        if (exact) note = 'Exact match!';
        else if (plural) note = `Singular/plural slip: you typed "${typed}".`;
        else if (close) note = `Close spelling (edit distance ${dist}): "${typed}" → "${x.blank.answer}".`;
        else note = `Answer: ${x.blank.answer}.`;
        return `<li><strong>#${i + 1}:</strong> ${esc(note)} <span style="color:#475569;">(Watch: ${esc(x.blank.trap || 'exact spelling')})</span></li>`;
      }).join('');
      const cls = ok === inputs.length ? 'is-ok' : (ok >= Math.ceil(inputs.length / 2) ? 'is-warn' : 'is-bad');
      res.innerHTML = `<div class="pte-prac-panel ${cls}"><h4>Score: ${ok} / ${inputs.length}</h4><ul class="pte-prac-list">${rows}</ul></div>`;
      api.markDone(ok, inputs.length);
    });
  }

  function renderHiw(body, item, _idx, api) {
    const aBar = createAudioBar(item.spokenText);
    const words = splitWords(item.displayedText);
    const flagged = new Set();
    const wrongMap = new Map();
    (item.wrongIndices || []).forEach(w => wrongMap.set(w.index, w));

    const meta = document.createElement('div');
    meta.className = 'pte-prac-meta';
    meta.style.marginBottom = '8px';

    const box = document.createElement('div');
    box.className = 'pte-prac-hiw-text';
    const tokBtns = words.map((w, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pte-prac-hiw-tok';
      btn.textContent = w;
      btn.addEventListener('click', () => {
        if (flagged.has(idx)) flagged.delete(idx);
        else flagged.add(idx);
        btn.classList.toggle('is-flagged', flagged.has(idx));
        updateStatus();
      });
      box.appendChild(btn);
      box.appendChild(document.createTextNode(' '));
      return btn;
    });

    function updateStatus() {
      const funcClicks = [];
      flagged.forEach(idx => {
        if (FUNCTION_WORDS.has(normWord(words[idx]))) funcClicks.push(words[idx]);
      });
      meta.innerHTML = `Flagged: <strong>${flagged.size}</strong> word${flagged.size === 1 ? '' : 's'} (click only changed words — floor-0 negative marking).` +
        (funcClicks.length ? ` <span style="color:#b45309;">Note: ${esc(funcClicks.join(', '))} is a function word (rarely altered in PTE HIW).</span>` : '');
    }
    updateStatus();

    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn pte-prac-btn-primary" data-primary="1" data-act="check">Check Highlighted Words</button>
      <button type="button" class="pte-prac-btn" data-act="reset">Clear Selection</button>
    `;
    const res = document.createElement('div');
    body.append(aBar, meta, box, actions, res);

    actions.querySelector('[data-act="reset"]').addEventListener('click', () => {
      flagged.clear();
      tokBtns.forEach(b => { b.className = 'pte-prac-hiw-tok'; });
      res.innerHTML = '';
      updateStatus();
    });

    actions.querySelector('[data-act="check"]').addEventListener('click', () => {
      let hits = 0;
      let fp = 0;
      tokBtns.forEach((b, idx) => {
        b.className = 'pte-prac-hiw-tok';
        const isWrong = wrongMap.has(idx);
        const isFlag = flagged.has(idx);
        if (isWrong && isFlag) { hits++; b.classList.add('is-hit'); }
        else if (!isWrong && isFlag) { fp++; b.classList.add('is-fp'); }
        else if (isWrong && !isFlag) { b.classList.add('is-miss'); }
      });
      const maxS = wrongMap.size;
      const score = Math.max(0, hits - fp);
      const tRows = (item.wrongIndices || []).map(w =>
        `<tr><td>${w.index + 1}</td><td>${esc(w.shown)}</td><td><strong>${esc(w.spoken)}</strong></td><td>${esc(w.kind || 'Substitution')}</td><td>${flagged.has(w.index) ? 'Caught' : 'Missed'}</td></tr>`
      ).join('');
      const cls = score === maxS ? 'is-ok' : (score > 0 ? 'is-warn' : 'is-bad');
      res.innerHTML = `
        <div class="pte-prac-panel ${cls}">
          <h4>Score: ${score} / ${maxS} (hits ${hits}, false clicks −${fp}, floor 0)</h4>
          <table class="pte-prac-table">
            <thead><tr><th>#</th><th>Shown</th><th>Spoken</th><th>Error type</th><th>Status</th></tr></thead>
            <tbody>${tRows}</tbody>
          </table>
        </div>
      `;
      api.markDone(score, maxS);
    });
  }

  function renderWfd(body, item, _idx, api) {
    const aBar = createAudioBar(item.text);
    const inp = document.createElement('textarea');
    inp.className = 'pte-prac-textarea';
    inp.rows = 2;
    inp.placeholder = 'Type the exact sentence you heard (check capital letter & final full stop)…';
    inp.spellcheck = false;

    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn pte-prac-btn-primary" data-primary="1" data-act="check">Check Dictation</button>
      <button type="button" class="pte-prac-btn" data-act="reveal">Show Sentence</button>
      <button type="button" class="pte-prac-btn" data-act="reset">Reset</button>
    `;
    const res = document.createElement('div');
    body.append(aBar, inp, actions, res);

    actions.querySelector('[data-act="reset"]').addEventListener('click', () => {
      inp.value = '';
      res.innerHTML = '';
    });

    actions.querySelector('[data-act="reveal"]').addEventListener('click', () => {
      res.innerHTML = `<div class="pte-prac-panel"><h4>Original sentence</h4><div style="font-size:15px;font-weight:600;color:#0f172a;">${esc(item.text)}</div>${item.watch ? `<div class="pte-prac-meta" style="margin-top:6px;">Watch words: ${esc(item.watch)}</div>` : ''}</div>`;
    });

    actions.querySelector('[data-act="check"]').addEventListener('click', () => {
      const typed = inp.value.trim();
      const diff = computeWordDiff(item.text, typed);
      const htmlTarget = diff.target.map((w, i) =>
        diff.matchedTarget.has(i) ? `<span class="pte-prac-diff-ok">${esc(w)}</span>` : `<span class="pte-prac-diff-miss">${esc(w)}</span>`
      ).join(' ');
      const capOk = typed ? /^[A-Z]/.test(typed) : false;
      const endOk = typed ? /[.?!]$/.test(typed) : false;
      const typoItems = diff.closeTypos.map(t =>
        `<li>${t.pluralHint ? 'Singular/plural' : 'Close spelling'} (distance ${t.dist}): <strong>${esc(t.typed)}</strong> → <strong>${esc(t.expected)}</strong></li>`
      ).join('');
      const cls = diff.hits === diff.total && capOk && endOk ? 'is-ok' : (diff.hits >= Math.ceil(diff.total * 0.7) ? 'is-warn' : 'is-bad');
      res.innerHTML = `
        <div class="pte-prac-panel ${cls}">
          <h4>Word Match: ${diff.hits} / ${diff.total} (${diff.total ? Math.round((diff.hits / diff.total) * 100) : 0}%)</h4>
          <div style="line-height:1.95;margin:6px 0;">${htmlTarget}</div>
          <div class="pte-prac-meta">Mechanics: Capital start ${capOk ? '✓' : '✗'} · Final punctuation ${endOk ? '✓' : '✗'}${item.watch ? ' · Watch: ' + esc(item.watch) : ''}</div>
          ${typoItems ? `<ul class="pte-prac-list">${typoItems}</ul>` : ''}
        </div>
      `;
      api.markDone(diff.hits, diff.total);
    });
  }

  // ── WRITING TASKS ──────────────────────────────────────────────────────────
  function renderSwt(body, item, _idx, api) {
    const pDiv = document.createElement('div');
    pDiv.className = 'pte-prac-passage';
    pDiv.textContent = item.passage;

    const ta = document.createElement('textarea');
    ta.className = 'pte-prac-textarea';
    ta.rows = 3;
    ta.placeholder = 'Write ONE complete sentence between 5 and 75 words (target 30–50 words)…';

    const meters = document.createElement('div');
    meters.className = 'pte-prac-meters';
    function updateMeters() {
      const text = ta.value.trim();
      const wc = countWords(text);
      const terminators = (text.match(/[.!?](?:\s|$)/g) || []).length;
      const semi = (text.match(/;/g) || []).length;
      const wcCls = wc >= 5 && wc <= 75 ? 'st-ok' : (wc > 0 ? 'st-bad' : '');
      const sCls = terminators === 1 ? 'st-ok' : (terminators > 1 ? 'st-bad' : '');
      meters.innerHTML = `
        <div class="pte-prac-stat ${wcCls}"><div class="pte-prac-stat-k">Word count (5–75)</div><div class="pte-prac-stat-v">${wc} words</div></div>
        <div class="pte-prac-stat ${sCls}"><div class="pte-prac-stat-k">Sentence count</div><div class="pte-prac-stat-v">${terminators}${terminators > 1 ? ' · Must be 1!' : ''}</div></div>
        <div class="pte-prac-stat ${semi > 1 ? 'st-warn' : ''}"><div class="pte-prac-stat-k">Semicolons</div><div class="pte-prac-stat-v">${semi}${semi > 1 ? ' · Keep ≤ 1' : ''}</div></div>
      `;
    }
    ta.addEventListener('input', updateMeters);
    updateMeters();

    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn pte-prac-btn-primary" data-primary="1" data-act="check">Evaluate Summary</button>
      <button type="button" class="pte-prac-btn" data-act="break">Show Structure Breakdown</button>
    `;
    const extra = document.createElement('div');
    const res = document.createElement('div');
    body.append(pDiv, ta, meters, actions, extra, res);

    actions.querySelector('[data-act="break"]').addEventListener('click', ev => {
      const open = extra.innerHTML !== '';
      if (open) { extra.innerHTML = ''; ev.currentTarget.textContent = 'Show Structure Breakdown'; return; }
      extra.innerHTML = `<div class="pte-prac-panel"><h4>Model sentence blueprint</h4><div>${esc(item.breakdown || '')}</div></div>`;
      ev.currentTarget.textContent = 'Hide Structure Breakdown';
    });

    actions.querySelector('[data-act="check"]').addEventListener('click', () => {
      const text = ta.value.trim();
      const wc = countWords(text);
      const terminators = (text.match(/[.!?](?:\s|$)/g) || []).length;
      const endsOk = /[.!?]$/.test(text);
      const formOk = wc >= 5 && wc <= 75 && terminators === 1 && endsOk;

      const passageWords = new Set(splitWords(item.passage).map(normWord).filter(w => w.length >= 4 && !FUNCTION_WORDS.has(w)));
      const userContent = splitWords(text).map(normWord).filter(w => w.length >= 4 && !FUNCTION_WORDS.has(w));
      const copied = userContent.filter(w => passageWords.has(w)).length;
      const overlapPct = userContent.length ? Math.round((copied / userContent.length) * 100) : 0;

      const low = text.toLowerCase();
      const kts = item.keyTerms || [];
      const hits = kts.filter(k => k.toLowerCase().split('/').some(a => low.includes(a.trim())));
      const misses = kts.filter(k => !hits.includes(k));
      const cls = formOk && hits.length >= Math.ceil(kts.length * 0.6) ? 'is-ok' : 'is-warn';
      res.innerHTML = `
        <div class="pte-prac-panel ${cls}">
          <h4>${formOk ? 'Form valid (1 sentence, 5–75w)' : 'Form issue — check word/sentence count'} · Key terms ${hits.length}/${kts.length} · Verbatim overlap ${overlapPct}%</h4>
          <div><strong>Covered:</strong> ${hits.length ? esc(hits.join(', ')) : 'None'}</div>
          ${misses.length ? `<div><strong>Missed:</strong> ${esc(misses.join(', '))}</div>` : ''}
          ${overlapPct > 65 ? '<div style="color:#b45309;margin-top:4px;">High word overlap with source — paraphrase more for higher vocabulary score.</div>' : ''}
          <h4 style="margin-top:10px;">Model summary (${countWords(item.model)}w)</h4>
          <div>${esc(item.model)}</div>
        </div>
      `;
      api.markDone(hits.length + (formOk ? 1 : 0), kts.length + 1);
    });
  }

  function renderWe(body, item, _idx, api) {
    const promptDiv = document.createElement('div');
    promptDiv.className = 'pte-prac-passage';
    promptDiv.innerHTML = `<strong>Prompt:</strong> ${esc(item.prompt)}`;

    const tabs = document.createElement('div');
    tabs.className = 'pte-prac-subtabs';
    tabs.innerHTML = `
      <button type="button" class="pte-prac-subtab active" data-tab="write">Write</button>
      <button type="button" class="pte-prac-subtab" data-tab="plan">Plan & Outline</button>
      <button type="button" class="pte-prac-subtab" data-tab="sample">Sample Essay</button>
    `;

    const writePane = document.createElement('div');
    const planPane = document.createElement('div');
    const samplePane = document.createElement('div');
    planPane.style.display = 'none';
    samplePane.style.display = 'none';

    const ta = document.createElement('textarea');
    ta.className = 'pte-prac-textarea';
    ta.rows = 10;
    ta.placeholder = 'Write a 4-paragraph essay (200–300 words)…';

    const meters = document.createElement('div');
    meters.className = 'pte-prac-meters';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'pte-prac-btn pte-prac-btn-primary';
    checkBtn.dataset.primary = '1';
    checkBtn.textContent = 'Run Essay Diagnostics';
    const res = document.createElement('div');

    function updateWeMeters() {
      const text = ta.value;
      const wc = countWords(text);
      const paras = text.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean).length;
      const ss = sentenceStats(text);
      const wcCls = wc >= 200 && wc <= 300 ? 'st-ok' : (wc >= 160 && wc <= 340 ? 'st-warn' : (wc > 0 ? 'st-bad' : ''));
      const pCls = paras === 4 ? 'st-ok' : (paras > 0 ? 'st-warn' : '');
      const sCls = ss.avg >= 14 && ss.avg <= 26 ? 'st-ok' : (ss.count >= 3 ? 'st-warn' : '');
      meters.innerHTML = `
        <div class="pte-prac-stat ${wcCls}"><div class="pte-prac-stat-k">Words (200–300)</div><div class="pte-prac-stat-v">${wc}</div></div>
        <div class="pte-prac-stat ${pCls}"><div class="pte-prac-stat-k">Paragraphs (target 4)</div><div class="pte-prac-stat-v">${paras}</div></div>
        <div class="pte-prac-stat ${sCls}"><div class="pte-prac-stat-k">Avg sentence length</div><div class="pte-prac-stat-v">${ss.count ? ss.avg + 'w' : '—'}</div></div>
      `;
    }
    ta.addEventListener('input', updateWeMeters);
    updateWeMeters();

    const actRow = document.createElement('div');
    actRow.className = 'pte-prac-actions';
    actRow.appendChild(checkBtn);
    writePane.append(ta, meters, actRow, res);

    planPane.innerHTML = `<div class="pte-prac-panel"><h4>4-paragraph outline</h4><ul class="pte-prac-list">${(item.plan || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
    const sampleParas = String(item.sample || '').split(/\n\s*\n/).map(p => `<p style="margin:0 0 10px 0;">${esc(p)}</p>`).join('');
    samplePane.innerHTML = `<div class="pte-prac-panel"><h4>Model essay (${countWords(item.sample)} words)</h4>${sampleParas}</div>`;

    tabs.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        tabs.querySelectorAll('[data-tab]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const t = btn.dataset.tab;
        writePane.style.display = t === 'write' ? '' : 'none';
        planPane.style.display = t === 'plan' ? '' : 'none';
        samplePane.style.display = t === 'sample' ? '' : 'none';
      });
    });

    checkBtn.addEventListener('click', () => {
      const text = ta.value.trim();
      const wc = countWords(text);
      const paras = text.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean).length;
      const inRange = wc >= 200 && wc <= 300;
      const informal = detectInformalWords(text);
      const contr = detectContractions(text);
      const mix = detectSpellingMix(text);
      const ss = sentenceStats(text);
      const notes = [];
      if (!inRange) notes.push(`Word count is ${wc}w — aim strictly for 200–300w (official Form rule).`);
      if (paras !== 4) notes.push(`Detected ${paras} paragraph${paras === 1 ? '' : 's'} (blank line between paragraphs). Target 4.`);
      if (informal.length) notes.push(`Informal phrasing spotted: ${informal.join(', ')}.`);
      if (contr.length) notes.push(`Contractions spotted: ${contr.join(', ')}. Use full forms in academic essays.`);
      if (mix.mixed) notes.push(`Mixed US/UK spelling: UK [${mix.uk.join(', ')}] vs US [${mix.us.join(', ')}].`);
      if (ss.count >= 4 && ss.avg < 11) notes.push(`Average sentence is short (${ss.avg}w) — combine ideas with complex clauses.`);
      if (ss.count >= 3 && ss.avg > 30) notes.push(`Average sentence is long (${ss.avg}w) — split run-on sentences for clarity.`);

      const checksPassed = (inRange ? 1 : 0) + (paras === 4 ? 1 : 0) + (!informal.length && !contr.length ? 1 : 0) + (!mix.mixed ? 1 : 0);
      res.innerHTML = `<div class="pte-prac-panel ${checksPassed === 4 ? 'is-ok' : (checksPassed >= 2 ? 'is-warn' : 'is-bad')}">
        <h4>Diagnostics: ${checksPassed} / 4 checks passed</h4>
        ${notes.length ? `<ul class="pte-prac-list">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : '<div>Clean academic structure, length, register, and spelling consistency!</div>'}
      </div>`;
      api.markDone(checksPassed, 4);
    });

    body.append(promptDiv, tabs, writePane, planPane, samplePane);
  }

  function renderEmail(body, item, _idx, api) {
    const promptDiv = document.createElement('div');
    promptDiv.className = 'pte-prac-passage';
    promptDiv.innerHTML = `<strong>${esc(item.title)} (${esc(item.register)}):</strong> ${esc(item.prompt)}<ul class="pte-prac-list" style="margin-top:8px;">${(item.points || []).map(p => `<li>${esc(p)}</li>`).join('')}</ul>`;

    const ta = document.createElement('textarea');
    ta.className = 'pte-prac-textarea';
    ta.rows = 8;
    ta.placeholder = 'Write your 80–120 word email including Subject, Greeting, Body, and Sign-off…';

    const meters = document.createElement('div');
    meters.className = 'pte-prac-meters';
    function updateMeters() {
      const wc = countWords(ta.value);
      const cls = wc >= 80 && wc <= 120 ? 'st-ok' : (wc >= 65 && wc <= 135 ? 'st-warn' : (wc > 0 ? 'st-bad' : ''));
      meters.innerHTML = `<div class="pte-prac-stat ${cls}"><div class="pte-prac-stat-k">Word count (target 80–120)</div><div class="pte-prac-stat-v">${wc} words</div></div>`;
    }
    ta.addEventListener('input', updateMeters);
    updateMeters();

    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn pte-prac-btn-primary" data-primary="1" data-act="check">Check Email</button>
      <button type="button" class="pte-prac-btn" data-act="sample">Show Model Email</button>
    `;
    const sampleBox = document.createElement('div');
    sampleBox.style.display = 'none';
    sampleBox.innerHTML = `<div class="pte-prac-panel"><h4>Model email (${countWords(item.sample)}w)</h4><div style="white-space:pre-line;">${esc(item.sample)}</div></div>`;
    const res = document.createElement('div');
    body.append(promptDiv, ta, meters, actions, sampleBox, res);

    actions.querySelector('[data-act="sample"]').addEventListener('click', ev => {
      const open = sampleBox.style.display !== 'none';
      sampleBox.style.display = open ? 'none' : 'block';
      ev.currentTarget.textContent = open ? 'Show Model Email' : 'Hide Model Email';
    });

    actions.querySelector('[data-act="check"]').addEventListener('click', () => {
      const text = ta.value.trim();
      const low = text.toLowerCase();
      const wc = countWords(text);
      const inRange = wc >= 80 && wc <= 120;
      const hasSubj = /(^|\n)\s*subject\s*:/i.test(text);
      const hasGreet = /\b(dear|hello|hi)\s+[a-z]/i.test(text);
      const hasSign = /\b(regards|sincerely|best wishes|best regards|thank you|yours)/i.test(text);
      const contr = detectContractions(text);
      const mix = detectSpellingMix(text);
      const reqs = item.requiredKeywords || [];
      const hits = reqs.filter(grp => grp.split('/').some(alt => low.includes(alt.trim().toLowerCase())));
      const misses = reqs.filter(g => !hits.includes(g));
      const formalWarn = /formal/i.test(item.register) && !/semi/i.test(item.register) && contr.length > 0;
      const score = (inRange ? 1 : 0) + (hasSubj ? 1 : 0) + (hasGreet && hasSign ? 1 : 0) + hits.length;
      const maxS = 3 + reqs.length;
      res.innerHTML = `
        <div class="pte-prac-panel ${score >= maxS - 1 ? 'is-ok' : 'is-warn'}">
          <h4>Email Check · ${score} / ${maxS}</h4>
          <ul class="pte-prac-list">
            <li>Length: ${wc}w (${inRange ? 'OK' : 'target 80–120w'})</li>
            <li>Subject line: ${hasSubj ? 'Found' : 'Missing ("Subject: ...")'} · Greeting: ${hasGreet ? 'Found' : 'Missing'} · Sign-off: ${hasSign ? 'Found' : 'Missing'}</li>
            <li>Required content: ${hits.length}/${reqs.length}${misses.length ? ' — missing: ' + esc(misses.join(', ')) : ' — all covered'}</li>
            ${formalWarn ? `<li>Formal register note: avoid contractions (${esc(contr.join(', '))}).</li>` : ''}
            ${mix.mixed ? `<li>Spelling mix detected: UK [${esc(mix.uk.join(', '))}] + US [${esc(mix.us.join(', '))}].</li>` : ''}
          </ul>
        </div>
      `;
      api.markDone(score, maxS);
    });
  }

  // ── SPEAKING TASKS ─────────────────────────────────────────────────────────
  function renderRa(body, item, _idx, api) {
    let showGuide = false;
    const pDiv = document.createElement('div');
    pDiv.className = 'pte-prac-passage';
    pDiv.textContent = item.text;

    const topBtns = document.createElement('div');
    topBtns.className = 'pte-prac-actions';
    topBtns.style.marginTop = '0';
    topBtns.style.marginBottom = '10px';
    topBtns.innerHTML = `<button type="button" class="pte-prac-btn pte-prac-btn-sm" data-act="guide">Show Phrasing Guide (Stress & Pauses)</button>`;
    const legend = document.createElement('div');
    legend.className = 'pte-prac-meta';
    legend.style.display = 'none';
    legend.style.marginBottom = '10px';
    legend.innerHTML = '<strong class="pte-prac-stress">Underlined bold</strong> = stressed content word · <span class="pte-prac-pause">│</span> short pause · <span class="pte-prac-pause-full">∥</span> full sentence pause';

    topBtns.querySelector('[data-act="guide"]').addEventListener('click', ev => {
      showGuide = !showGuide;
      if (showGuide && item.phrased) {
        pDiv.innerHTML = renderPhrasedSafe(item.phrased);
        legend.style.display = 'block';
        ev.currentTarget.textContent = 'Hide Phrasing Guide';
      } else {
        pDiv.textContent = item.text;
        legend.style.display = 'none';
        ev.currentTarget.textContent = 'Show Phrasing Guide (Stress & Pauses)';
      }
    });

    const aBar = createAudioBar(item.text, { playLabel: 'Listen to Model' });
    const rec = createRecorderWidget({
      prepSec: 35,
      recSec: 40,
      matchText: item.text,
      idealWpm: [120, 155],
      subtitle: 'Read naturally at 120–155 WPM — keep phrasing smooth and do not self-correct mid-word.',
      onResult: (h, t) => api.markDone(h, t)
    });
    body.append(topBtns, legend, pDiv, aBar, rec, renderChecklist([
      'Smooth phrasing across punctuation without robotic word-by-word stops',
      'Clear stress on content words (nouns, verbs, adjectives) rather than articles',
      'Steady natural pace (~120–155 WPM) with no long hesitations (>3 seconds)'
    ]));
  }

  function renderRs(body, item, _idx, api) {
    const aBar = createAudioBar(item.text);
    const rec = createRecorderWidget({
      prepSec: 0,
      recSec: 15,
      matchText: item.text,
      subtitle: 'Listen once, pause briefly, and repeat immediately at normal speed.',
      onResult: (h, t) => api.markDone(h, t)
    });
    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `<button type="button" class="pte-prac-btn" data-act="rev">Reveal Sentence & Memory Chunks</button>`;
    const box = document.createElement('div');
    box.style.display = 'none';
    const chunksHtml = (item.chunks || []).map(c => `<span class="pte-prac-chunk">${esc(c)}</span>`).join('');
    box.innerHTML = `<div class="pte-prac-panel"><h4>Original sentence</h4><div style="font-size:15px;font-weight:700;color:#0f172a;margin-bottom:8px;">${esc(item.text)}</div><div class="pte-prac-meta">3-chunk memory split:</div><div class="pte-prac-chunk-box">${chunksHtml}</div></div>`;
    actions.querySelector('[data-act="rev"]').addEventListener('click', ev => {
      const open = box.style.display !== 'none';
      box.style.display = open ? 'none' : 'block';
      ev.currentTarget.textContent = open ? 'Reveal Sentence & Memory Chunks' : 'Hide Sentence';
    });
    body.append(aBar, rec, actions, box);
  }

  function renderDi(body, item, _idx, api) {
    const svgBox = document.createElement('div');
    svgBox.className = 'pte-prac-svg-wrap';
    svgBox.innerHTML = item.svg;
    const rec = createRecorderWidget({
      prepSec: 25,
      recSec: 40,
      milestones: [
        { start: 0, end: 6, label: 'Intro' },
        { start: 6, end: 14, label: 'Overview' },
        { start: 14, end: 30, label: 'Key Details' },
        { start: 30, end: 40, label: 'Conclusion' }
      ],
      subtitle: 'Follow the live pacing markers above for a balanced 30–36s description.',
      onResult: (h, t) => api.markDone(h, t)
    });
    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `<button type="button" class="pte-prac-btn" data-act="mod">Show Model Response</button>`;
    const mBox = document.createElement('div');
    mBox.style.display = 'none';
    mBox.innerHTML = `<div class="pte-prac-panel"><h4>Model response</h4><div>${esc(item.model)}</div></div>`;
    actions.querySelector('[data-act="mod"]').addEventListener('click', ev => {
      const open = mBox.style.display !== 'none';
      mBox.style.display = open ? 'none' : 'block';
      ev.currentTarget.textContent = open ? 'Show Model Response' : 'Hide Model Response';
    });
    body.append(svgBox, rec, renderChecklist(item.checklist), actions, mBox);
  }

  function renderRl(body, item, _idx, api) {
    const aBar = createAudioBar(item.transcript);
    const notes = document.createElement('textarea');
    notes.className = 'pte-prac-textarea';
    notes.rows = 3;
    notes.placeholder = 'Jot shorthand notes: Topic · Point 1 · Point 2 · Takeaway…';
    notes.style.marginBottom = '10px';
    const rec = createRecorderWidget({
      prepSec: 10,
      recSec: 40,
      milestones: [
        { start: 0, end: 6, label: 'Topic' },
        { start: 6, end: 28, label: 'Core Points' },
        { start: 28, end: 40, label: 'Takeaway' }
      ],
      onResult: (h, t) => api.markDone(h, t)
    });
    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn" data-act="kn">Show Shorthand Notes</button>
      <button type="button" class="pte-prac-btn" data-act="mod">Show Model</button>
      <button type="button" class="pte-prac-btn" data-act="tr">Show Transcript</button>
    `;
    const box = document.createElement('div');
    function toggle(mode, title, html) {
      if (box.dataset.mode === mode) { box.innerHTML = ''; box.dataset.mode = ''; return; }
      box.dataset.mode = mode;
      box.innerHTML = `<div class="pte-prac-panel"><h4>${esc(title)}</h4>${html}</div>`;
    }
    actions.querySelector('[data-act="kn"]').addEventListener('click', () =>
      toggle('kn', 'Shorthand note pattern', `<ul class="pte-prac-list">${(item.keyNotes || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`)
    );
    actions.querySelector('[data-act="mod"]').addEventListener('click', () => toggle('mod', 'Model retell', `<div>${esc(item.model)}</div>`));
    actions.querySelector('[data-act="tr"]').addEventListener('click', () => toggle('tr', 'Lecture transcript', `<div>${esc(item.transcript)}</div>`));
    body.append(aBar, notes, rec, actions, box);
  }

  function renderAsq(body, item, _idx, api) {
    const aBar = createAudioBar(item.q);
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'pte-prac-input';
    inp.placeholder = 'Type your 1–3 word answer…';

    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn pte-prac-btn-primary" data-primary="1" data-act="check">Check Answer</button>
      <button type="button" class="pte-prac-btn" data-act="rev">Reveal</button>
    `;
    const res = document.createElement('div');
    body.append(aBar, inp, actions, res);

    actions.querySelector('[data-act="rev"]').addEventListener('click', () => {
      res.innerHTML = `<div class="pte-prac-panel"><h4>Question & Accepted Answer</h4><div>${esc(item.q)}</div><div style="margin-top:4px;"><strong>${esc((item.accepted || []).join(' / '))}</strong></div></div>`;
    });

    actions.querySelector('[data-act="check"]').addEventListener('click', () => {
      const val = normWord(inp.value.replace(/^(a|an|the)\s+/i, ''));
      const ok = (item.accepted || []).some(a => {
        const na = normWord(a);
        return val === na || val.includes(na) || (val.length >= 4 && levenshtein(val, na) <= 1);
      });
      res.innerHTML = `<div class="pte-prac-panel ${ok ? 'is-ok' : 'is-bad'}"><h4>${ok ? 'Correct!' : 'Accepted answer: ' + esc((item.accepted || []).join(' / '))}</h4><div>Question: ${esc(item.q)}</div></div>`;
      api.markDone(ok ? 1 : 0, 1);
    });
  }

  function renderRts(body, item, _idx, api) {
    const pDiv = document.createElement('div');
    pDiv.className = 'pte-prac-passage';
    pDiv.innerHTML = `<strong>Scenario (${esc(item.register || 'Spoken')}):</strong> ${esc(item.prompt)}`;
    const rec = createRecorderWidget({
      prepSec: 10,
      recSec: 40,
      milestones: [
        { start: 0, end: 8, label: 'Greeting' },
        { start: 8, end: 30, label: 'Key Message' },
        { start: 30, end: 40, label: 'Polite Close' }
      ],
      onResult: (h, t) => api.markDone(h, t)
    });
    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `<button type="button" class="pte-prac-btn" data-act="mod">Show Model Response</button>`;
    const mBox = document.createElement('div');
    mBox.style.display = 'none';
    mBox.innerHTML = `<div class="pte-prac-panel"><h4>Model response</h4><div>${esc(item.model)}</div></div>`;
    actions.querySelector('[data-act="mod"]').addEventListener('click', ev => {
      const open = mBox.style.display !== 'none';
      mBox.style.display = open ? 'none' : 'block';
      ev.currentTarget.textContent = open ? 'Show Model Response' : 'Hide Model Response';
    });
    body.append(pDiv, rec, renderChecklist(item.checklist), actions, mBox);
  }

  function renderSgd(body, item, _idx, api) {
    const liveBanner = document.createElement('div');
    liveBanner.className = 'pte-prac-speaker-live';
    liveBanner.style.display = 'none';

    const aBar = createAudioBar(ctrl => {
      const speakers = item.speakers || [];
      let totalWords = 0;
      speakers.forEach(s => { totalWords += countWords(s.line); });
      ctrl.startProgress(totalWords, ctrl.rate);
      let idx = 0;
      const speakNext = () => {
        if (ctrl.isCancelled() || idx >= speakers.length) {
          liveBanner.style.display = 'none';
          if (!ctrl.isCancelled()) {
            ctrl.setStatus('Group discussion complete — 10s prep starts when you click Start Practice.');
            ctrl.finish();
          }
          return;
        }
        const sp = speakers[idx++];
        liveBanner.style.display = 'block';
        liveBanner.textContent = 'Speaking now: ' + sp.name;
        ctrl.setStatus('Playing ' + sp.name + '…');
        const u = new SpeechSynthesisUtterance(sp.line);
        u.pitch = sp.pitch || 1.0;
        u.rate = (sp.rate || 0.96) * ctrl.rate;
        if (ctrl.voice) { u.voice = ctrl.voice; u.lang = ctrl.voice.lang; }
        u.onend = () => { safeTimer(speakNext, 420); };
        u.onerror = () => { safeTimer(speakNext, 250); };
        try { window.speechSynthesis.speak(u); } catch (_) { speakNext(); }
      };
      speakNext();
    }, {
      playLabel: 'Play 3-Speaker Discussion',
      onStop: () => { liveBanner.style.display = 'none'; }
    });

    const notes = document.createElement('textarea');
    notes.className = 'pte-prac-textarea';
    notes.rows = 3;
    notes.placeholder = 'Track all 3 speakers: Speaker 1 view · Speaker 2 view · Speaker 3 compromise…';
    notes.style.marginBottom = '10px';

    // Official PTE Academic SGD timing: 10s prep + 120s speaking
    const rec = createRecorderWidget({
      prepSec: 10,
      recSec: 120,
      milestones: [
        { start: 0, end: 15, label: 'Topic' },
        { start: 15, end: 55, label: 'View 1' },
        { start: 55, end: 90, label: 'View 2' },
        { start: 90, end: 110, label: 'View 3' },
        { start: 110, end: 120, label: 'Wrap-up' }
      ],
      subtitle: 'Official timing: 10s prep · 2 min speaking covering all three viewpoints.',
      onResult: (h, t) => api.markDone(h, t)
    });

    const actions = document.createElement('div');
    actions.className = 'pte-prac-actions';
    actions.innerHTML = `
      <button type="button" class="pte-prac-btn" data-act="kn">Show Speaker Notes</button>
      <button type="button" class="pte-prac-btn" data-act="mod">Show Model</button>
      <button type="button" class="pte-prac-btn" data-act="tr">Show Transcript</button>
    `;
    const box = document.createElement('div');
    function toggle(mode, title, html) {
      if (box.dataset.mode === mode) { box.innerHTML = ''; box.dataset.mode = ''; return; }
      box.dataset.mode = mode;
      box.innerHTML = `<div class="pte-prac-panel"><h4>${esc(title)}</h4>${html}</div>`;
    }
    actions.querySelector('[data-act="kn"]').addEventListener('click', () =>
      toggle('kn', 'Speaker viewpoint summary', `<ul class="pte-prac-list">${(item.keyNotes || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`)
    );
    actions.querySelector('[data-act="mod"]').addEventListener('click', () => toggle('mod', 'Model response', `<div>${esc(item.model)}</div>`));
    actions.querySelector('[data-act="tr"]').addEventListener('click', () =>
      toggle('tr', 'Full 3-speaker transcript', (item.speakers || []).map(s => `<p style="margin:0 0 8px 0;"><strong>${esc(s.name)}:</strong> ${esc(s.line)}</p>`).join(''))
    );
    body.append(liveBanner, aBar, notes, rec, actions, box);
  }

  // ── Module Initializers ────────────────────────────────────────────────────
  function initReading() {
    injectStyles();
    currentModule = 'reading';
    renderModuleSummary('reading', 'pte-mod-summary');
    if (initialized.has('reading')) return;
    const D = window.PTE_PRACTICE_DATA && window.PTE_PRACTICE_DATA.reading;
    if (!D) return;
    initialized.add('reading');

    mountShell('pte-prac-rwfib', { mod: 'reading', taskKey: 'reading:rwfib', title: 'Interactive R&W Fill in the Blanks', items: D.rwfib, metaExtra: it => (it.parts.filter(p => typeof p === 'object').length) + ' blanks', renderItem: renderRwFib });
    mountShell('pte-prac-mcqm', { mod: 'reading', taskKey: 'reading:mcqm', title: 'Interactive MCQ — Multiple Answers', items: D.mcqm, defaultTip: 'Negative marking applies (+1 correct, −1 wrong, minimum score per item is 0).', renderItem: (b, it, i, a) => renderMcq(b, it, i, a, { multi: true, passage: it.passage }) });
    mountShell('pte-prac-rop', { mod: 'reading', taskKey: 'reading:rop', title: 'Interactive Re-order Paragraphs', items: D.rop, metaExtra: it => it.blocks.length + ' sentences · ' + (it.blocks.length - 1) + ' pairs', renderItem: renderRop });
    mountShell('pte-prac-rfib', { mod: 'reading', taskKey: 'reading:rfib', title: 'Interactive Reading Fill in the Blanks', items: D.rfib, metaExtra: it => (it.parts.filter(p => typeof p === 'object').length) + ' blanks · ' + it.pool.length + '-word pool', renderItem: renderRfib });
    mountShell('pte-prac-mcqs', { mod: 'reading', taskKey: 'reading:mcqs', title: 'Interactive MCQ — Single Answer', items: D.mcqs, renderItem: (b, it, i, a) => renderMcq(b, it, i, a, { multi: false, passage: it.passage }) });
  }

  function initListening() {
    injectStyles();
    currentModule = 'listening';
    renderModuleSummary('listening', 'pte-mod-summary');
    if (initialized.has('listening')) return;
    const D = window.PTE_PRACTICE_DATA && window.PTE_PRACTICE_DATA.listening;
    if (!D) return;
    initialized.add('listening');

    mountShell('pte-prac-sst', { mod: 'listening', taskKey: 'listening:sst', title: 'Interactive Summarise Spoken Text', items: D.sst, renderItem: renderSst });
    mountShell('pte-prac-mcqm', { mod: 'listening', taskKey: 'listening:mcqm', title: 'Interactive Listening MCQ — Multiple', items: D.mcqm, renderItem: (b, it, i, a) => renderMcq(b, it, i, a, { multi: true, audio: true }) });
    mountShell('pte-prac-lfib', { mod: 'listening', taskKey: 'listening:lfib', title: 'Interactive Listening Fill in the Blanks', items: D.lfib, renderItem: renderLfib });
    mountShell('pte-prac-hcs', { mod: 'listening', taskKey: 'listening:hcs', title: 'Interactive Highlight Correct Summary', items: D.hcs, renderItem: (b, it, i, a) => renderMcq(b, it, i, a, { multi: false, audio: true, question: 'Which summary best represents the spoken extract?' }) });
    mountShell('pte-prac-hiw', { mod: 'listening', taskKey: 'listening:hiw', title: 'Interactive Highlight Incorrect Words', items: D.hiw, metaExtra: it => (it.wrongIndices || []).length + ' errors hidden', renderItem: renderHiw });
    mountShell('pte-prac-mcqs', { mod: 'listening', taskKey: 'listening:mcqs', title: 'Interactive Listening MCQ — Single', items: D.mcqs, renderItem: (b, it, i, a) => renderMcq(b, it, i, a, { multi: false, audio: true }) });
    mountShell('pte-prac-smw', { mod: 'listening', taskKey: 'listening:smw', title: 'Interactive Select Missing Word', items: D.smw, renderItem: (b, it, i, a) => {
      const aBar = createAudioBar(it.spokenPrefix, { beepAtEnd: true });
      b.appendChild(aBar);
      renderMcq(b, it, i, a, { multi: false, audio: false, question: 'Which word or phrase best replaces the final beep?' });
    }});
    mountShell('pte-prac-wfd', { mod: 'listening', taskKey: 'listening:wfd', title: 'Interactive Write from Dictation', items: D.wfd, metaExtra: it => countWords(it.text) + ' words', defaultTip: 'Write every word accurately — each correct word earns 1 mark for both Listening and Writing.', renderItem: renderWfd });
  }

  function initWriting() {
    injectStyles();
    currentModule = 'writing';
    renderModuleSummary('writing', 'pte-mod-summary');
    if (initialized.has('writing')) return;
    const D = window.PTE_PRACTICE_DATA && window.PTE_PRACTICE_DATA.writing;
    if (!D) return;
    initialized.add('writing');

    mountShell('pte-prac-swt', { mod: 'writing', taskKey: 'writing:swt', title: 'Interactive Summarise Written Text', items: D.swt, renderItem: renderSwt });
    mountShell('pte-prac-we', { mod: 'writing', taskKey: 'writing:we', title: 'Interactive Write Essay (200–300w)', items: D.we, renderItem: renderWe });
    mountShell('pte-prac-email', { mod: 'writing', taskKey: 'writing:email', title: 'Interactive PTE Core Write Email', items: D.email, renderItem: renderEmail });
  }

  function initSpeaking() {
    injectStyles();
    currentModule = 'speaking';
    renderModuleSummary('speaking', 'pte-mod-summary');
    if (initialized.has('speaking')) return;
    const D = window.PTE_PRACTICE_DATA && window.PTE_PRACTICE_DATA.speaking;
    if (!D) return;
    initialized.add('speaking');

    mountShell('pte-prac-ra', { mod: 'speaking', taskKey: 'speaking:ra', title: 'Interactive Read Aloud', items: D.ra, metaExtra: it => countWords(it.text) + ' words', renderItem: renderRa });
    mountShell('pte-prac-rs', { mod: 'speaking', taskKey: 'speaking:rs', title: 'Interactive Repeat Sentence', items: D.rs, metaExtra: it => countWords(it.text) + ' words', renderItem: renderRs });
    mountShell('pte-prac-di', { mod: 'speaking', taskKey: 'speaking:di', title: 'Interactive Describe Image', items: D.di, renderItem: renderDi });
    mountShell('pte-prac-rl', { mod: 'speaking', taskKey: 'speaking:rl', title: 'Interactive Re-tell Lecture', items: D.rl, renderItem: renderRl });
    mountShell('pte-prac-asq', { mod: 'speaking', taskKey: 'speaking:asq', title: 'Interactive Answer Short Question', items: D.asq, renderItem: renderAsq });
    mountShell('pte-prac-rts', { mod: 'speaking', taskKey: 'speaking:rts', title: 'Interactive Respond to a Situation', items: D.rts, renderItem: renderRts });
    mountShell('pte-prac-sgd', { mod: 'speaking', taskKey: 'speaking:sgd', title: 'Interactive Summarise Group Discussion', items: D.sgd, renderItem: renderSgd });
  }

  window.PTEPractice = {
    initReading,
    initListening,
    initWriting,
    initSpeaking,
    stopAll,
    getModuleSummary,
    renderModuleSummary,
    resetModuleProgress,
    // Expose pure helpers for testing
    _helpers: {
      levenshtein,
      detectSpellingMix,
      detectInformalWords,
      computeWordDiff,
      renderPhrasedSafe,
      sentenceStats,
      countWords
    }
  };

  void TASK_COUNTS_FALLBACK;
})();
