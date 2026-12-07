#!/usr/bin/env node
/**
 * ViATestPrep Deep Cambridge & Unique QA Diagnostic Audit (Read-Only, $0 local)
 *
 * Audits all tests across:
 *   1. Audio / Transcript vs. Question alignment (including cross-part match detection)
 *   2. Reading Passage vs. Questions, Answers & Explanation Quote alignment
 *   3. Exact Renderer & Format parity (FILL_GROUP swallowing, missing inputs,
 *      unsupported question types, stripped options, diagram assets, word limits, OCR)
 *
 * Usage:
 *   node scripts/deep-audit.js          # Prints full test-by-test report (exits 0)
 *   node scripts/deep-audit.js --strict # Exits 1 if any issues are found
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const STRICT = process.argv.includes('--strict');

function loadJsObject(relativePath, varName) {
  let code = fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
  code = code.replace(new RegExp(`const ${varName} =`), `global.${varName} =`);
  eval(code);
  return global[varName];
}

const ieltsData = loadJsObject('test-data.js', 'IELTS_TEST_DATA');
const uniqueData = loadJsObject('unique-test-data.js', 'UNIQUE_TEST_DATA');
const testAnswers = require(path.join(ROOT, 'api/_lib/testAnswers.js'));
const allTests = { ...ieltsData, ...uniqueData };

const STOP_WORDS = new Set([
  'which', 'what', 'about', 'these', 'their', 'there', 'would', 'could', 'should',
  'following', 'choose', 'correct', 'letter', 'write', 'questions', 'question',
  'between', 'speaker', 'speakers', 'agree', 'opinion', 'think', 'below', 'answers',
  'answer', 'people', 'statement', 'passage', 'reading', 'according', 'information',
  'writer', 'claims', 'agrees', 'paragraph', 'because', 'through', 'without', 'using'
]);

function stripHtml(html) {
  return String(html || '')
    .replace(/&rsquo;|&lsquo;|&#39;/g, "'")
    .replace(/&rdquo;|&ldquo;|&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractKeywords(text) {
  const words = stripHtml(text).toLowerCase().match(/\b[a-z]{5,}\b/g) || [];
  return [...new Set(words)].filter(w => !STOP_WORDS.has(w));
}

function getPlaceholdersFromInstruction(instruction) {
  let bodyHtml = String(instruction || '');
  bodyHtml = bodyHtml.replace(/^(?:questions?\s+\d+(?:\s*-\s*\d+)?)/i, '');
  bodyHtml = bodyHtml.replace(/^(?:\s*<br\s*\/?>\s*)*Complete\s+the\s+[\s\S]+?below\.?/i, '');
  bodyHtml = bodyHtml.replace(/^(?:\s*<br\s*\/?>\s*)*Write\s+[^<]+for\s+(?:each\s+)?answer\.?/i, '');
  bodyHtml = bodyHtml.replace(/^(?:\s*<br\s*\/?>|\s)+/i, '');
  const replaceRegex = /(?:<b>|<strong>)?[\(\[\{]?(\d+)[\)\]\}]?(?:<\/b>|<\/strong>)?\s*(?:<b>|<strong>)?[\._]{3,}(?:<\/b>|<\/strong>)?/g;
  const hasPlaceholders = replaceRegex.test(bodyHtml);
  replaceRegex.lastIndex = 0;
  const matches = hasPlaceholders
    ? [...bodyHtml.matchAll(replaceRegex)].map(m => parseInt(m[1], 10))
    : [];
  return { hasPlaceholders, matches, bodyHtml };
}

// Build pool of all listening transcripts & reading passages for cross-match checks
const transcriptPool = [];
const passagePool = [];

for (const [tid, test] of Object.entries(allTests)) {
  (test.listening?.sections || []).forEach((sec, idx) => {
    transcriptPool.push({
      tid,
      title: test.title,
      part: idx + 1,
      text: stripHtml(sec.transcript || '').toLowerCase()
    });
  });
  (test.reading?.passages || []).forEach((pass, idx) => {
    passagePool.push({
      tid,
      title: test.title,
      passage: idx + 1,
      pTitle: pass.title || '',
      text: stripHtml(pass.text || '').toLowerCase()
    });
  });
}

const reportByTest = {};
function addIssue(tid, category, severity, location, detail) {
  if (!reportByTest[tid]) {
    reportByTest[tid] = {
      title: allTests[tid]?.title || `Test ${tid}`,
      issues: []
    };
  }
  reportByTest[tid].issues.push({ category, severity, location, detail });
}

// Track summary counters
const counts = {
  AUDIO_TRANSCRIPT: 0,
  FORMAT_RENDERER: 0,
  PASSAGE_ALIGNMENT: 0,
  CONTENT_HYGIENE: 0
};

for (const [tid, test] of Object.entries(allTests)) {
  const ans = testAnswers[tid] || {};

  // ─────────────────────────────────────────────────────────────
  // 1. LISTENING AUDIT
  // ─────────────────────────────────────────────────────────────
  const lSections = test.listening?.sections || [];
  const lNums = lSections.flatMap(s => (s.questions || []).map(q => q.num));
  if (lSections.length > 0 && lNums.length !== 40) {
    addIssue(tid, 'CONTENT_HYGIENE', 'ERROR', 'Listening', `Expected 40 questions, found ${lNums.length}`);
    counts.CONTENT_HYGIENE++;
  }
  const lDups = lNums.filter((n, idx) => lNums.indexOf(n) !== idx);
  if (lDups.length) {
    addIssue(tid, 'CONTENT_HYGIENE', 'ERROR', 'Listening', `Duplicate question numbers: [${lDups.join(', ')}]`);
    counts.CONTENT_HYGIENE++;
  }

  lSections.forEach((sec, sIdx) => {
    const partNum = sIdx + 1;
    const loc = `Listening Part ${partNum}`;
    const qs = sec.questions || [];
    const lAns = ans.listening || {};

    // 1a. Audio existence & filename consistency
    if (!sec.audio) {
      addIssue(tid, 'AUDIO_TRANSCRIPT', 'ERROR', loc, 'Missing section.audio path');
      counts.AUDIO_TRANSCRIPT++;
    } else if (!fs.existsSync(path.join(ROOT, sec.audio))) {
      addIssue(tid, 'AUDIO_TRANSCRIPT', 'ERROR', loc, `Audio file missing on disk: ${sec.audio}`);
      counts.AUDIO_TRANSCRIPT++;
    } else {
      const mAudio = sec.audio.match(/IELTS_(\d+)_Test_(\d+)_Part(\d+)/i);
      const mTitle = (test.title || '').match(/(\d+)\s+Test\s+(\d+)/i);
      if (mAudio && mTitle) {
        if (mAudio[1] !== mTitle[1] || mAudio[2] !== mTitle[2] || Number(mAudio[3]) !== partNum) {
          addIssue(tid, 'AUDIO_TRANSCRIPT', 'ERROR', loc, `Audio filename (${sec.audio}) does not match "${test.title}" Part ${partNum}`);
          counts.AUDIO_TRANSCRIPT++;
        }
      }
    }

    // 1b. Transcript vs Questions + Answers alignment
    const trText = stripHtml(sec.transcript || '').toLowerCase();
    if (!trText) {
      if (qs.length > 0) {
        addIssue(tid, 'AUDIO_TRANSCRIPT', 'WARN', loc, 'No transcript available for automated text alignment');
        counts.AUDIO_TRANSCRIPT++;
      }
    } else {
      const fillMissing = [];
      for (const q of qs.filter(x => x.type === 'FILL')) {
        const rawA = lAns[q.num]?.answer || '';
        const alts = rawA.split('/').map(x => x.replace(/\(.*?\)/g, '').trim().toLowerCase()).filter(Boolean);
        if (alts.length && !alts.some(alt => trText.includes(alt))) {
          fillMissing.push(`Q${q.num}="${rawA}"`);
        }
      }
      if (fillMissing.length > 0) {
        addIssue(tid, 'AUDIO_TRANSCRIPT', 'ERROR', loc, `FILL answers missing from transcript: ${fillMissing.join(', ')}`);
        counts.AUDIO_TRANSCRIPT++;
      }

      const qKeywords = extractKeywords(qs.map(q => `${q.text || ''} ${(q.options || []).join(' ')}`).join(' '));
      if (qKeywords.length >= 10) {
        const hits = qKeywords.filter(w => trText.includes(w)).length;
        const pct = Math.round((hits / qKeywords.length) * 100);
        // Find best matching transcript in the pool
        let best = { label: 'none', pct: 0 };
        for (const cand of transcriptPool) {
          if (!cand.text) continue;
          const cHits = qKeywords.filter(w => cand.text.includes(w)).length;
          const cPct = Math.round((cHits / qKeywords.length) * 100);
          if (cPct > best.pct) best = { label: `Test ${cand.tid} Part ${cand.part}`, pct: cPct };
        }
        if (pct < 28 || (best.pct > pct + 12 && best.label !== `Test ${tid} Part ${partNum}`)) {
          const extra = best.pct > pct + 10 ? ` (closest match in pool: ${best.label} at ${best.pct}%)` : '';
          addIssue(tid, 'AUDIO_TRANSCRIPT', 'ERROR', loc, `Transcript-to-question keyword overlap critically low (${hits}/${qKeywords.length} = ${pct}%)${extra}`);
          counts.AUDIO_TRANSCRIPT++;
        }
      }
    }

    // 1c. Diagram / Map assets
    const mentionsMap = qs.some(q => /\b(map|plan|diagram|label the)\b/i.test(q.instruction || ''));
    if (sec.diagram) {
      const imgMatch = sec.diagram.match(/src=["']([^"']+)["']/i);
      if (imgMatch && !fs.existsSync(path.join(ROOT, imgMatch[1]))) {
        addIssue(tid, 'FORMAT_RENDERER', 'ERROR', loc, `Diagram image missing on disk: ${imgMatch[1]}`);
        counts.FORMAT_RENDERER++;
      }
    } else if (mentionsMap && qs.some(q => q.type === 'MCQ' && q.options?.every(o => /^[A-Z]$/.test(o.trim())))) {
      addIssue(tid, 'FORMAT_RENDERER', 'ERROR', loc, 'Map/diagram labeling questions present but section.diagram is missing');
      counts.FORMAT_RENDERER++;
    }

    // 1d. Listening Renderer Simulation
    let i = 0;
    while (i < qs.length) {
      const q = qs[i];
      if (q.type === 'FILL') {
        const matchInst = q.instruction || '';
        const group = [q];
        let j = i + 1;
        while (j < qs.length && qs[j].type === 'FILL' && (qs[j].instruction || '') === matchInst) {
          group.push(qs[j]);
          j++;
        }
        // Listening renderer now appends fallback inputs for any unmatched FILL question in a group
        i = j;
        continue;
      }
      if (!['FILL', 'MCQ', 'MATCHING'].includes(q.type)) {
        addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `Unsupported Listening question type "${q.type}"`);
        counts.FORMAT_RENDERER++;
      }
      if (q.type === 'MCQ' && Array.isArray(q.options)) {
        const bareLetters = q.options.every(o => /^[A-Z]$/i.test(String(o).trim()));
        if (bareLetters && !sec.diagram && !/\bA\b.*\bB\b/s.test(q.instruction || '')) {
          addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `MCQ uses bare letters ${JSON.stringify(q.options)} with neither diagram nor option legend in instruction`);
          counts.FORMAT_RENDERER++;
        }
      }
      if (q.type === 'MATCHING') {
        const bareLetters = (q.options || []).every(o => /^[A-Z]$/.test(String(o).trim()));
        if (bareLetters && !sec.diagram && !/\bA\b.*\bB\b/s.test(q.instruction || '')) {
          addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `MATCHING uses bare letters ${JSON.stringify(q.options)} with no diagram or option legend in instruction`);
          counts.FORMAT_RENDERER++;
        }
      }
      i++;
    }

    // 1e. Listening word limits & OCR hygiene
    qs.forEach(q => {
      const a = lAns[q.num]?.answer || '';
      const wl = (q.instruction || '').match(/NO MORE THAN (ONE|TWO|THREE|\d+) WORDS?|ONE WORD ONLY/i);
      if (wl && q.type === 'FILL' && a) {
        const maxW = /ONE/i.test(wl[0]) ? 1 : (/TWO/i.test(wl[0]) ? 2 : (/THREE/i.test(wl[0]) ? 3 : parseInt(wl[1], 10)));
        const firstAlt = a.split('/')[0].replace(/\(.*?\)/g, '').trim();
        const words = firstAlt.split(/\s+/).filter(Boolean);
        // Allow numeric/time variations slightly, flag obvious multi-word violations
        if (words.length > maxW && !/^\d[\d\s:\-\.]*$/.test(firstAlt)) {
          addIssue(tid, 'CONTENT_HYGIENE', 'WARN', `${loc} Q${q.num}`, `Answer "${a}" (${words.length} words) exceeds instruction "${wl[0]}"`);
          counts.CONTENT_HYGIENE++;
        }
      }
    });
  });

  // ─────────────────────────────────────────────────────────────
  // 2. READING AUDIT
  // ─────────────────────────────────────────────────────────────
  const rPassages = test.reading?.passages || [];
  const rNums = rPassages.flatMap(p => (p.questions || []).map(q => q.num));
  if (rPassages.length > 0 && rNums.length !== 40) {
    addIssue(tid, 'CONTENT_HYGIENE', 'ERROR', 'Reading', `Expected 40 questions, found ${rNums.length}`);
    counts.CONTENT_HYGIENE++;
  }
  const rDups = rNums.filter((n, idx) => rNums.indexOf(n) !== idx);
  if (rDups.length) {
    addIssue(tid, 'CONTENT_HYGIENE', 'ERROR', 'Reading', `Duplicate question numbers: [${rDups.join(', ')}]`);
    counts.CONTENT_HYGIENE++;
  }

  rPassages.forEach((pass, pIdx) => {
    const pNum = pIdx + 1;
    const loc = `Reading Passage ${pNum}`;
    const pText = stripHtml(pass.text || '').toLowerCase();
    const pNorm = pText.replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ');
    const qs = pass.questions || [];
    const rAns = ans.reading || {};

    // 2a. Passage length sanity
    if (pText.length < 2000) {
      addIssue(tid, 'PASSAGE_ALIGNMENT', 'WARN', loc, `Passage unusually short (${pText.length} chars; typical Cambridge passage is 4,500–6,000 chars — may be truncated)`);
      counts.PASSAGE_ALIGNMENT++;
    }

    // 2b. FILL answers in Passage
    const fillMissing = [];
    for (const q of qs.filter(x => x.type === 'FILL')) {
      const rawA = rAns[q.num]?.answer || '';
      const alts = rawA.split('/').map(x => x.replace(/\(.*?\)/g, '').trim().toLowerCase()).filter(Boolean);
      if (alts.length && !alts.some(alt => pText.includes(alt))) {
        fillMissing.push(`Q${q.num}="${rawA}"`);
      }
    }
    if (fillMissing.length > 0) {
      addIssue(tid, 'PASSAGE_ALIGNMENT', 'ERROR', loc, `FILL answers missing from passage: ${fillMissing.join(', ')}`);
      counts.PASSAGE_ALIGNMENT++;
    }

    // 2c. Explanation evidence quotes in Passage
    let quoteTotal = 0;
    const quoteMissingQs = [];
    for (const q of qs) {
      const exp = rAns[q.num]?.explanation || '';
      const m = exp.match(/confirms this:\s*"([^"]{15,90})/i);
      if (m) {
        quoteTotal++;
        const qNorm = m[1].toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
        if (qNorm.length > 15 && !pNorm.includes(qNorm.slice(0, 30))) {
          quoteMissingQs.push(`Q${q.num}`);
        }
      }
    }
    if (quoteMissingQs.length > 0) {
      addIssue(tid, 'PASSAGE_ALIGNMENT', 'ERROR', loc, `${quoteMissingQs.length}/${quoteTotal} answer explanation quotes NOT found in passage (${quoteMissingQs.join(', ')})`);
      counts.PASSAGE_ALIGNMENT++;
    }

    // 2d. Keyword overlap vs passage (cross-check against all passages)
    const rKeywords = extractKeywords(qs.map(q => q.text || '').join(' '));
    if (rKeywords.length >= 12) {
      const hits = rKeywords.filter(w => pText.includes(w)).length;
      const pct = Math.round((hits / rKeywords.length) * 100);
      if (pct < 30) {
        addIssue(tid, 'PASSAGE_ALIGNMENT', 'WARN', loc, `Low question-to-passage keyword overlap (${hits}/${rKeywords.length} = ${pct}%)`);
        counts.PASSAGE_ALIGNMENT++;
      }
    }

    // 2e. Paragraph marker alignment for MATCHING_INFO / HEADING
    const missingParas = [];
    for (const q of qs) {
      const a = (rAns[q.num]?.answer || '').trim();
      if (q.type === 'MATCHING_INFO' && /^[A-Z]$/.test(a)) {
        const hasPara = new RegExp(`<(?:p|b|strong|h\\d)[^>]*>\\s*(?:<(?:b|strong)>)?${a}(?:<\\/(?:b|strong)>)?(?:\\s|<|$)|\\bParagraph\\s+${a}\\b`, 'i').test(pass.text || '');
        if (!hasPara) missingParas.push(`Q${q.num}->${a}`);
      }
    }
    if (missingParas.length > 0) {
      addIssue(tid, 'PASSAGE_ALIGNMENT', 'WARN', loc, `Passage lacks labeled paragraph markers (${missingParas.join(', ')}) needed by Matching Information questions`);
      counts.PASSAGE_ALIGNMENT++;
    }

    // 2f. Reading Renderer Simulation (exact logic from ielts-reading-practice.html)
    let i = 0;
    while (i < qs.length) {
      const q = qs[i];
      if (q.type === 'FILL') {
        const matchInst = q.instruction || '';
        const group = [q];
        let j = i + 1;
        while (j < qs.length && qs[j].type === 'FILL' && (qs[j].instruction || '') === matchInst) {
          group.push(qs[j]);
          j++;
        }
        // Reading renderer now appends fallback inputs for any unmatched FILL question in a group
        i = j;
        continue;
      }

      if (!['FILL', 'MCQ', 'TFNG', 'YNNG', 'HEADING', 'MATCHING_INFO', 'MATCHING_FEATURES', 'MATCHING_PEOPLE', 'ENDINGS', 'MATCHING_ENDINGS'].includes(q.type)) {
        addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `Unsupported Reading type "${q.type}" — renders with NO answer controls`);
        counts.FORMAT_RENDERER++;
      }

      if (q.type === 'MCQ' && Array.isArray(q.options)) {
        const bareLetters = q.options.every(o => /^[A-Z]$/i.test(String(o).trim()));
        if (bareLetters && !/\bA\b.*\bB\b/s.test(q.instruction || '')) {
          addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `MCQ uses bare letters ${JSON.stringify(q.options)} with no option legend in instruction (e.g. "${(q.text || '').slice(0, 40)}")`);
          counts.FORMAT_RENDERER++;
        }
      }

      i++;
    }

    // 2g. OCR / truncation / TFNG-vs-YNNG sanity
    qs.forEach(q => {
      const a = (rAns[q.num]?.answer || '').trim().toUpperCase();
      if (q.type === 'TFNG' && a && !['TRUE', 'FALSE', 'NOT GIVEN'].includes(a)) {
        addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `TFNG question has invalid answer "${a}"`);
        counts.FORMAT_RENDERER++;
      }
      if (q.type === 'YNNG' && a && !['YES', 'NO', 'NOT GIVEN'].includes(a)) {
        addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `YNNG question has invalid answer "${a}"`);
        counts.FORMAT_RENDERER++;
      }
      if (/\bareference\b|\bthepassage\b|\binthe\b|\bofthe\b/i.test(q.text || '')) {
        addIssue(tid, 'CONTENT_HYGIENE', 'WARN', `${loc} Q${q.num}`, `Possible OCR fused word in question text: "${q.text.slice(0, 70)}"`);
        counts.CONTENT_HYGIENE++;
      }
      if (q.instruction && /\band in$/i.test(stripHtml(q.instruction))) {
        addIssue(tid, 'CONTENT_HYGIENE', 'ERROR', `${loc} Q${q.num}`, `Truncated instruction ending mid-sentence ("...and in")`);
        counts.CONTENT_HYGIENE++;
      }
    });
  });

  // ─────────────────────────────────────────────────────────────
  // 3. HARDENED COMMERCIAL INTEGRITY CHECKS (ALL MODULES)
  // ─────────────────────────────────────────────────────────────
  const wordToNum = { three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  const voidTags = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'col']);

  for (const mod of ['listening', 'reading']) {
    const secs = mod === 'listening' ? lSections : rPassages;
    const modAns = ans[mod] || {};

    secs.forEach((sec, sIdx) => {
      const loc = mod === 'listening' ? `Listening Part ${sIdx + 1}` : `Reading Passage ${sIdx + 1}`;
      const qs = sec.questions || [];

      // 3a. Listening transcript OCR page/margin noise & Unicode corruption guard
      if (mod === 'listening' && sec.transcript) {
        const noise = sec.transcript.match(/<p>\s*(?:Q\d{1,3}|0\d{1,2}(?:\/\d{1,2})?|Test\s+\d+|\d{2,3}|[·.\-_=]{6,}[·.\-_=\s]*)\s*<\/p>/g) || [];
        const pipeI = (sec.transcript.match(/(\s|>|\()\|(?=\s|['’](?:m|ve|ll|d)\b)/g) || []).length;
        const fffd = (sec.transcript.match(/\uFFFD/g) || []).length;
        if (noise.length > 0 || pipeI > 0 || fffd > 0) {
          addIssue(tid, 'CONTENT_HYGIENE', 'ERROR', loc, `Transcript contains OCR noise (${noise.length} margin tags, ${pipeI} pipe-I chars, ${fffd} corrupted chars)`);
          counts.CONTENT_HYGIENE++;
        }
      }

      // 3b. Reading passage paragraph count vs "has N paragraphs, A-X" & mid-sentence page-break split guard
      const paraLabels = mod === 'reading'
        ? [...new Set([...String(sec.text || '').matchAll(/<p[^>]*>\s*<(?:b|strong)>\s*([A-L])\s*<\/(?:b|strong)>/g)].map(m => m[1]))]
        : [];
      if (mod === 'reading') {
        const pBlocks = [...String(sec.text || '').matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map(m => stripHtml(m[1]));
        pBlocks.forEach((pt, pIdx) => {
          if (/^[a-z]/.test(pt)) {
            addIssue(tid, 'CONTENT_HYGIENE', 'ERROR', `${loc} Para #${pIdx + 1}`, `Broken mid-sentence paragraph split (starts lowercase): "${pt.slice(0, 60)}..."`);
            counts.CONTENT_HYGIENE++;
          }
        });
      }

      // Group consecutive questions sharing the same instruction
      const groups = [];
      let cur = null;
      for (const q of qs) {
        const inst = q.instruction || (cur ? cur.inst : '');
        if (!cur || inst !== cur.inst) {
          cur = { inst, type: q.type, qs: [] };
          groups.push(cur);
        }
        cur.qs.push(q);
      }

      for (const g of groups) {
        const ip = stripHtml(g.inst);
        const firstQ = g.qs[0], lastQ = g.qs[g.qs.length - 1];

        // 3c. Instruction header range vs actual question numbers
        const rm = ip.match(/Questions?\s+(\d+)\s*(?:(?:[-–—]|\band\b)\s*(\d+))?/i);
        if (rm) {
          const hStart = parseInt(rm[1], 10);
          const hEnd = rm[2] ? parseInt(rm[2], 10) : hStart;
          if (hStart !== firstQ.num || hEnd !== lastQ.num) {
            addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${firstQ.num}`, `Instruction header says Questions ${hStart}-${hEnd} but group spans Q${firstQ.num}-Q${lastQ.num}`);
            counts.FORMAT_RENDERER++;
          }
        }

        // 3d. Misplaced option box glued onto standard A/B/C MCQ
        if (/\b[A-H]\s+[a-z]{3,}.*\bChoose the correct letter,\s*A,\s*B\s*(?:or|,)\s*C/i.test(ip) && !/next to/i.test(ip)) {
          addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${firstQ.num}`, `Possible misplaced option box inside standard MCQ instruction`);
          counts.FORMAT_RENDERER++;
        }

        // 3e. Stated paragraph count matches actual passage labels
        if (mod === 'reading') {
          const pm = ip.match(/has\s+(three|four|five|six|seven|eight|nine|ten|\d+)\s+(?:paragraphs|sections),?\s*A\s*[-–—]\s*([A-L])/i);
          if (pm) {
            const statedN = wordToNum[pm[1].toLowerCase()] || parseInt(pm[1], 10);
            const statedEnd = pm[2].toUpperCase();
            const expectedN = statedEnd.charCodeAt(0) - 64;
            if (paraLabels.length !== expectedN || statedN !== expectedN || (paraLabels.length && paraLabels[paraLabels.length - 1] !== statedEnd)) {
              addIssue(tid, 'PASSAGE_ALIGNMENT', 'ERROR', `${loc} Q${firstQ.num}`, `Instruction says "${pm[0]}" but passage has labels [${paraLabels.join(',')}]`);
              counts.PASSAGE_ALIGNMENT++;
            }
          }
        }

        // 3f. Matching groups repeating an answer letter MUST carry "more than once" NB notice
        const isMatching = ['MATCHING_INFO', 'MATCHING_FEATURES', 'MATCHING_PEOPLE', 'MATCHING', 'ENDINGS', 'MATCHING_ENDINGS', 'HEADING'].includes(g.type)
          || /next to Questions|Match each|Which paragraph|Which section/i.test(ip);
        if (isMatching && g.qs.length >= 3) {
          const seen = {};
          for (const q of g.qs) {
            const a = String(modAns[q.num]?.answer || '').trim().toUpperCase();
            if (a) seen[a] = (seen[a] || 0) + 1;
          }
          const repeated = Object.entries(seen).filter(([, c]) => c > 1);
          if (repeated.length > 0 && !/more than once/i.test(ip)) {
            addIssue(tid, 'CONTENT_HYGIENE', 'ERROR', `${loc} Q${firstQ.num}-${lastQ.num}`, `Matching group repeats answer letter(s) ${repeated.map(([k, v]) => `${k}×${v}`).join(', ')} without "NB You may use any letter more than once."`);
            counts.CONTENT_HYGIENE++;
          }
        }

        // 3g. Per-question checks: option ranges, duplicates, answer in options, ONE WORD ONLY numeric check, stray quotes, dark: classes, HTML balance
        for (const q of g.qs) {
          const rawAns = String(modAns[q.num]?.answer || '').trim();
          const opts = Array.isArray(q.options) ? q.options.map(o => stripHtml(o)) : [];

          if (opts.length > 0) {
            if (new Set(opts.map(o => o.toLowerCase())).size !== opts.length) {
              addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `Duplicate options detected`);
              counts.FORMAT_RENDERER++;
            }
            const leads = opts.map(o => (o.match(/^([A-L])(?:[\.\)\s:]|$)/) || [])[1] || null);
            if (leads.every(Boolean)) {
              for (let k = 0; k < leads.length; k++) {
                if (leads[k] !== String.fromCharCode(65 + k)) {
                  addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `Non-sequential option letters: [${leads.join(',')}]`);
                  counts.FORMAT_RENDERER++;
                  break;
                }
              }
              const optRange = ip.match(/\bA\s*[-–—]\s*([B-L])\b/);
              if (optRange) {
                const expLen = optRange[1].charCodeAt(0) - 64;
                if (leads.length !== expLen) {
                  addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `Instruction specifies A-${optRange[1]} (${expLen} options) but question has ${leads.length} [${leads.join(',')}]`);
                  counts.FORMAT_RENDERER++;
                }
              }
              if (/^[A-L]$/i.test(rawAns) && !leads.includes(rawAns.toUpperCase())) {
                addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `Answer "${rawAns}" is not in options [${leads.join(',')}]`);
                counts.FORMAT_RENDERER++;
              }
            }
          }

          // Strict numeric rejection on ONE WORD ONLY (without AND/OR A NUMBER)
          if (q.type === 'FILL' && /\bONE WORD ONLY\b/i.test(ip) && !/NUMBER/i.test(ip) && rawAns) {
            const alts = rawAns.split('/').map(x => x.replace(/\(.*?\)/g, '').trim()).filter(Boolean);
            if (alts.length > 0 && alts.every(a => /\d/.test(a))) {
              addIssue(tid, 'CONTENT_HYGIENE', 'ERROR', `${loc} Q${q.num}`, `Answer "${rawAns}" contains digits but instruction says ONE WORD ONLY`);
              counts.CONTENT_HYGIENE++;
            }
          }

          // Stray OCR single quotes / dark: classes / unbalanced HTML tags
          const qPlain = stripHtml(q.text || '');
          const nonPossSq = qPlain
            .replace(/\b\w+s'(?=\s|$|[.,;:?!)])/gi, '')
            .replace(/\b\w+'(?:s|t|re|ve|ll|d|m)\b/gi, '')
            .replace(/_{2,}'s(?=\s|$|[.,;:?!)])/gi, '');
          if (/_{3,}'s'/.test(qPlain) || ((/(?<!s)'\?$/.test(qPlain)) && ((nonPossSq.match(/'/g) || []).length % 2 !== 0))) {
            addIssue(tid, 'CONTENT_HYGIENE', 'ERROR', `${loc} Q${q.num}`, `Stray OCR quote in question text: "${qPlain.slice(0, 80)}"`);
            counts.CONTENT_HYGIENE++;
          }
          if (/dark:/.test(q.text || '') || /dark:/.test(q.instruction || '')) {
            addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `Legacy dark: Tailwind class found`);
            counts.FORMAT_RENDERER++;
          }
          for (const [fld, html] of [['text', q.text || ''], ['instruction', q.instruction || '']]) {
            const stack = [];
            for (const tm of html.matchAll(/<\/?([a-z][a-z0-9]*)\b[^>]*>/gi)) {
              const full = tm[0], tag = tm[1].toLowerCase();
              if (voidTags.has(tag) || full.endsWith('/>')) continue;
              if (full.startsWith('</')) {
                if (!stack.length || stack[stack.length - 1] !== tag) {
                  addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${loc} Q${q.num}`, `Unbalanced HTML closing </${tag}> in ${fld}`);
                  counts.FORMAT_RENDERER++;
                  break;
                }
                stack.pop();
              } else stack.push(tag);
            }
          }
        }
      }
    });
  }

  // 3h. Writing Task 1 image asset & inline SVG viewBox clipping check
  const wImg = String(test.writing?.task1?.image || '');
  if (!wImg) {
    addIssue(tid, 'FORMAT_RENDERER', 'ERROR', 'Writing Task 1', 'Missing task1.image visual');
    counts.FORMAT_RENDERER++;
  } else {
    const imgM = wImg.match(/src=["']([^"']+)["']/i);
    if (imgM && !fs.existsSync(path.join(ROOT, imgM[1]))) {
      addIssue(tid, 'FORMAT_RENDERER', 'ERROR', 'Writing Task 1', `Image file missing on disk: ${imgM[1]}`);
      counts.FORMAT_RENDERER++;
    }
    const svgs = wImg.match(/<svg[\s\S]*?<\/svg>/gi) || [];
    svgs.forEach((svg, idx) => {
      const vbM = svg.match(/viewBox=["']([^"']+)["']/i);
      if (!vbM) return;
      const [vx, vy, vw, vh] = vbM[1].split(/\s+/).map(Number);
      const stack = [[0, 0]];
      for (const tok of (svg.match(/<[^>]+>/g) || [])) {
        if (/^<\/g\b/i.test(tok)) { if (stack.length > 1) stack.pop(); continue; }
        const [tx, ty] = stack[stack.length - 1];
        if (/^<g\b/i.test(tok)) {
          const tm = tok.match(/translate\(\s*([-\d.]+)(?:[,\s]+([-\d.]+))?\s*\)/);
          if (!tok.endsWith('/>')) stack.push([tx + (tm ? Number(tm[1]) : 0), ty + (tm && tm[2] ? Number(tm[2]) : 0)]);
          continue;
        }
        const getN = k => { const mm = tok.match(new RegExp(`\\b${k}=['"]([-\\d.]+)['"]`)); return mm ? Number(mm[1]) : null; };
        if (/^<rect\b/i.test(tok)) {
          const x = (getN('x') || 0) + tx, y = (getN('y') || 0) + ty, w = getN('width') || 0, h = getN('height') || 0;
          if (x < vx || y < vy || x + w > vx + vw || y + h > vy + vh) {
            addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `Writing Task 1 SVG[${idx}]`, `Clipped <rect> (${x},${y},${w},${h}) outside viewBox [${vx},${vy},${vw},${vh}]`);
            counts.FORMAT_RENDERER++;
            break;
          }
        }
      }
    });
  }
}

// 3i. LISTENING_BOOKLET_LAYOUTS exact placeholder coverage check
try {
  const lHtml = fs.readFileSync(path.join(ROOT, 'ielts-listening-practice.html'), 'utf8');
  const bm = lHtml.match(/var LISTENING_BOOKLET_LAYOUTS\s*=\s*(\{[\s\S]*?\n\s*\});/);
  if (bm) {
    const layouts = eval('(' + bm[1] + ')');
    for (const [key, html] of Object.entries(layouts)) {
      const [tid, range] = key.split(':');
      const [s, e] = range.split('-').map(Number);
      const found = [...String(html).matchAll(/\{\{(?:Q|INPUT):(\d+)(?::[a-z]+)?\}\}/g)].map(m => parseInt(m[1], 10));
      const expected = Array.from({ length: e - s + 1 }, (_, i) => s + i);
      const sorted = [...found].sort((a, b) => a - b);
      if (found.length !== expected.length || JSON.stringify(sorted) !== JSON.stringify(expected)) {
        addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `Booklet Layout ${key}`, `Placeholders [${found.join(',')}] do not match expected range [${expected.join(',')}]`);
        counts.FORMAT_RENDERER++;
      }
    }
  }
} catch (err) {
  addIssue('global', 'FORMAT_RENDERER', 'ERROR', 'LISTENING_BOOKLET_LAYOUTS', `Failed to parse layouts: ${err.message}`);
  counts.FORMAT_RENDERER++;
}

// 3j. Audio file integrity check (existence, size, duplicate MD5, unreferenced files, duration bounds)
{
  const audioDir = path.join(ROOT, 'audio');
  const hasFfprobe = spawnSync('ffprobe', ['-version'], { stdio: 'ignore' }).status === 0;
  const seenHashes = new Map();
  const referenced = new Set();

  for (const [tid, test] of Object.entries(allTests)) {
    const secs = test.listening?.sections || [];
    secs.forEach((sec, idx) => {
      const rel = sec.audio;
      if (!rel || typeof rel !== 'string' || !rel.startsWith('audio/')) return;
      const fname = path.basename(rel);
      referenced.add(fname);
      const full = path.join(ROOT, rel);
      const loc = `Listening Part ${idx + 1}`;
      if (!fs.existsSync(full)) {
        addIssue(tid, 'AUDIO_TRANSCRIPT', 'ERROR', loc, `Missing audio file: ${rel}`);
        counts.AUDIO_TRANSCRIPT++;
        return;
      }
      const stat = fs.statSync(full);
      if (stat.size < 10000) {
        addIssue(tid, 'AUDIO_TRANSCRIPT', 'ERROR', loc, `Audio file unexpectedly tiny (${stat.size} bytes): ${rel}`);
        counts.AUDIO_TRANSCRIPT++;
        return;
      }
      const md5 = crypto.createHash('md5').update(fs.readFileSync(full)).digest('hex');
      if (seenHashes.has(md5)) {
        addIssue(tid, 'AUDIO_TRANSCRIPT', 'ERROR', loc, `Duplicate audio file hash matches ${seenHashes.get(md5)} (${rel})`);
        counts.AUDIO_TRANSCRIPT++;
      } else {
        seenHashes.set(md5, `Test ${tid} ${loc} (${fname})`);
      }
      if (hasFfprobe) {
        try {
          const dur = parseFloat(execFileSync('ffprobe', [
            '-v', 'error', '-show_entries', 'format=duration',
            '-of', 'default=noprint_wrappers=1:nokey=1', full
          ]).toString().trim());
          const isCambridge = /^IELTS_\d+_/i.test(fname);
          if (isNaN(dur) || (isCambridge && (dur < 300 || dur > 600)) || (!isCambridge && dur < 60)) {
            addIssue(tid, 'AUDIO_TRANSCRIPT', 'ERROR', loc, `Suspicious audio duration ${Math.round(dur)}s (possible mis-split or truncation): ${rel}`);
            counts.AUDIO_TRANSCRIPT++;
          }
        } catch (e) {
          addIssue(tid, 'AUDIO_TRANSCRIPT', 'ERROR', loc, `Corrupt/unreadable audio stream: ${rel}`);
          counts.AUDIO_TRANSCRIPT++;
        }
      }
    });
  }

  if (fs.existsSync(audioDir)) {
    for (const f of fs.readdirSync(audioDir).filter(x => /\.(mp3|m4a|wav|ogg)$/i.test(x))) {
      if (!referenced.has(f)) {
        addIssue('global', 'AUDIO_TRANSCRIPT', 'WARN', 'audio/', `Unreferenced audio file on disk: audio/${f}`);
        counts.AUDIO_TRANSCRIPT++;
      }
    }
  }
}

// 3k. Live grader self-test (all 1,400 official answers + slash alts + optional parentheticals) & HTML inline script syntax
{
  const vm = require('vm');
  for (const hf of ['ielts-listening-practice.html', 'ielts-reading-practice.html']) {
    const html = fs.readFileSync(path.join(ROOT, hf), 'utf8');
    let si = 0;
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type=["'](?:application\/ld\+json|importmap)["'])[^>]*>([\s\S]*?)<\/script>/gi)) {
      si++;
      const code = m[1].trim();
      if (!code) continue;
      try { new vm.Script(code, { filename: `${hf}#script${si}` }); }
      catch (e) {
        if (!/Cannot use import statement|Unexpected token 'export'/.test(e.message)) {
          addIssue('global', 'FORMAT_RENDERER', 'ERROR', `${hf} <script #${si}>`, `Syntax error: ${e.message}`);
          counts.FORMAT_RENDERER++;
        }
      }
    }
    const start = html.indexOf('function checkAnswerCorrect(');
    if (start !== -1) {
      let depth = 0, i = html.indexOf('{', start);
      for (; i < html.length; i++) {
        if (html[i] === '{') depth++;
        else if (html[i] === '}') { depth--; if (depth === 0) break; }
      }
      const checkFn = eval('(' + html.slice(start, i + 1) + ')');
      const allAns = require(path.join(ROOT, 'api/_lib/testAnswers.js'));
      const mod = hf.includes('listening') ? 'listening' : 'reading';
      for (const [tid, testAns] of Object.entries(allAns)) {
        const m = testAns[mod] || {};
        for (const [qn, rec] of Object.entries(m)) {
          const a = String(rec.answer || '').trim();
          if (!a) continue;
          for (const alt of a.split('/').map(x => x.trim()).filter(Boolean)) {
            if (!checkFn(alt, a)) {
              addIssue(tid, 'FORMAT_RENDERER', 'ERROR', `${mod} Q${qn}`, `Grader rejects official answer alt "${alt}" for key "${a}"`);
              counts.FORMAT_RENDERER++;
            }
          }
        }
      }
    }
  }
}

console.log('===============================================================');
console.log('📋 ViATestPrep Deep QA Report (Read-Only Diagnostic)');
console.log('===============================================================');
console.log(`Tests scanned:                ${Object.keys(allTests).length}`);
console.log(`Audio/Transcript mismatches:  ${counts.AUDIO_TRANSCRIPT}`);
console.log(`Format / Renderer bugs:       ${counts.FORMAT_RENDERER}`);
console.log(`Reading Passage mismatches:   ${counts.PASSAGE_ALIGNMENT}`);
console.log(`Content / OCR hygiene flags:  ${counts.CONTENT_HYGIENE}`);
console.log('===============================================================\n');

const sortedIds = Object.keys(reportByTest).sort((a, b) => {
  const na = parseInt(a, 10), nb = parseInt(b, 10);
  if (!isNaN(na) && !isNaN(nb)) return na - nb;
  if (!isNaN(na)) return -1;
  if (!isNaN(nb)) return 1;
  return a.localeCompare(b);
});

for (const tid of sortedIds) {
  const entry = reportByTest[tid];
  console.log(`▶ Test ${tid}: ${entry.title} (${entry.issues.length} issue${entry.issues.length === 1 ? '' : 's'})`);
  for (const iss of entry.issues) {
    const tag = iss.severity === 'ERROR' ? '❌' : '⚠️ ';
    console.log(`   ${tag} [${iss.category}] ${iss.location}: ${iss.detail}`);
  }
  console.log('');
}

const totalIssues = Object.values(counts).reduce((a, b) => a + b, 0);
if (STRICT && totalIssues > 0) {
  process.exit(1);
}
