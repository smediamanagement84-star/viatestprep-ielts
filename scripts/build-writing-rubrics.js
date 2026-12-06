// scripts/build-writing-rubrics.js
// Generates api/_lib/writingRubrics.js from test-data.js + unique-test-data.js
// so Vercel serverless functions have compact, zero-cold-start per-test rubrics
// (Layer 1) without loading 1MB+ frontend test bundles.

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const {
  buildTermVector,
  extractConcepts,
  extractStudentNumbers,
  fnv1a32,
  tokenizeSimple,
} = require('../api/_lib/writingSemantics');

const ROOT = path.resolve(__dirname, '..');

function stripHtml(str) {
  return String(str || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&mdash;|—/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ENTITY_STOP = new Set([
  'the', 'this', 'that', 'these', 'those', 'however', 'overall', 'meanwhile', 'moreover',
  'furthermore', 'in', 'on', 'at', 'by', 'for', 'from', 'with', 'to', 'of', 'and', 'but',
  'while', 'whereas', 'although', 'though', 'during', 'between', 'after', 'before', 'since',
  'when', 'first', 'second', 'third', 'finally', 'next', 'then', 'similarly', 'conversely',
  'notably', 'strikingly', 'clearly', 'additionally', 'consequently', 'therefore', 'thus',
  'as', 'it', 'its', 'they', 'their', 'both', 'all', 'each', 'another', 'other', 'most',
  'many', 'some', 'few', 'such', 'one', 'two', 'three', 'four', 'five', 'six', 'ten',
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september',
  'october', 'november', 'december', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday',
  'saturday', 'sunday', 'summarise', 'summarize', 'table', 'graph', 'chart', 'charts',
  'diagram', 'plans', 'plan', 'bar', 'line', 'pie', 'task', 'writing', 'ielts', 'figure',
  'figures', 'data', 'percentage', 'number', 'total', 'average', 'annually', 'annual',
  'monthly', 'weekly', 'daily', 'years', 'year', 'today', 'now', 'currently', 'previously',
  'initially', 'subsequently', 'looking', 'turning', 'comparing', 'moving', 'regarding',
  'starting', 'beginning', 'ending', 'following', 'according', 'despite', 'unlike', 'among',
  'across', 'around', 'roughly', 'nearly', 'approximately', 'almost', 'only', 'just', 'over',
  'under', 'above', 'below', 'between', 'into', 'onto', 'upon', 'per', 'cent', 'percent',
  'million', 'billion', 'thousand', 'hours', 'dollars', 'euros', 'pounds', 'how', 'what',
  'write', 'you', 'your', 'give', 'include', 'make', 'select', 'report', 'here', 'there',
]);

// Extract prominent proper-noun entities (countries, cities, named sites, Country X/Y)
// and domain-specific repeated category nouns from Task 1 prompt + model answer.
function extractTask1Entities(prompt, model) {
  const combined = `${prompt}\n${model}`;
  const candidates = new Map();

  // 1. Multi-word & single-word capitalized proper nouns appearing mid-sentence
  //    (plus explicit Country X / Country Y / US / UK / NYC).
  const sentences = combined.split(/(?<=[.!?])\s+|\n+/);
  for (const sent of sentences) {
    const cleaned = sent.trim();
    if (!cleaned) continue;
    // Skip very first word of sentence unless it's a known acronym or multi-word phrase
    const rx = /\b([A-Z][a-zA-Z]{1,}(?:\s+(?:of\s+)?[A-Z][a-zA-Z]{0,}){0,2})\b/g;
    let m;
    while ((m = rx.exec(cleaned)) !== null) {
      const phrase = m[1].trim();
      const lower = phrase.toLowerCase();
      if (m.index === 0 && !phrase.includes(' ') && phrase !== phrase.toUpperCase()) continue;
      if (ENTITY_STOP.has(lower)) continue;
      const parts = lower.split(/\s+/);
      if (parts.every(p => ENTITY_STOP.has(p))) continue;
      // Filter leading stopwords like "In Malaysia" -> "Malaysia"
      const trimmed = phrase.replace(/^(?:The|In|On|At|By|For|From|Of|With|To|As|While|Whereas|Between|During|However|Overall|Additionally|Finally|Next|Then|First|Second)\s+/i, '').trim();
      if (!trimmed || trimmed.length < 2) continue;
      const tLow = trimmed.toLowerCase();
      if (ENTITY_STOP.has(tLow)) continue;
      if (/^(january|february|march|april|may|june|july|august|september|october|november|december)$/i.test(tLow)) continue;
      candidates.set(tLow, { label: trimmed, count: (candidates.get(tLow)?.count || 0) + 1 });
    }
  }

  // Keep entities that appear at least twice, or are explicit countries/acronyms/Country X/Y
  const ranked = [...candidates.values()]
    .filter(c => c.count >= 2 || /^(us|usa|uk|country [a-z])$/i.test(c.label))
    .sort((a, b) => b.count - a.count)
    .map(c => c.label);

  // Dedupe substrings and US/UK aliases
  const ALIAS_CANON = {
    us: 'united states', usa: 'united states', american: 'united states', americans: 'united states', 'united states': 'united states',
    uk: 'united kingdom', british: 'united kingdom', britain: 'united kingdom', 'united kingdom': 'united kingdom',
    european: 'europe', asian: 'asia',
  };
  const seenCanon = new Set();
  const deduped = [];
  for (const ent of ranked) {
    const low = ent.toLowerCase();
    const canon = ALIAS_CANON[low] || low;
    if (seenCanon.has(canon)) continue;
    if (/^(asian|european|american|british|western|eastern|northern|southern)$/i.test(low)) continue;
    if (deduped.some(existing => existing.toLowerCase().includes(low) || low.includes(existing.toLowerCase()))) {
      continue;
    }
    seenCanon.add(canon);
    deduped.push(ent);
    if (deduped.length >= 8) break;
  }

  return deduped;
}

function detectTask1Kind(prompt, modelNumCount) {
  const p = prompt.toLowerCase();
  if (modelNumCount <= 4) {
    if (/\b(map|maps|floor plan|plans? below show|site of|layout|harbour|harbor|redevelop)/.test(p)) {
      return 'map';
    }
    if (/\b(diagram|process|cycle|how .* is (made|produced|manufactured)|production of|manufactur)/.test(p)) {
      return 'process';
    }
  }
  return 'data';
}

function extractHashes(text, n, step = 1) {
  const words = tokenizeSimple(text);
  const out = new Set();
  for (let i = 0; i <= words.length - n; i += step) {
    out.add(fnv1a32(words.slice(i, i + n).join(' ')));
  }
  return [...out];
}

function promptFingerprint(prompt) {
  const words = tokenizeSimple(prompt).filter(w => w.length >= 4 && !ENTITY_STOP.has(w));
  return [...new Set(words)].slice(0, 12);
}

function topVectorEntries(vec, maxTerms = 70) {
  const entries = Object.entries(vec)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxTerms);
  const out = {};
  for (const [k, v] of entries) out[k] = Number(v.toFixed(3));
  return out;
}

function main() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  const t1Src = fs.readFileSync(path.join(ROOT, 'test-data.js'), 'utf8');
  const t2Src = fs.readFileSync(path.join(ROOT, 'unique-test-data.js'), 'utf8');
  const allData = vm.runInContext(`${t1Src}\n${t2Src}\n;IELTS_TEST_DATA`, ctx);

  const ids = Object.keys(allData);
  const rawDocs = [];

  for (const id of ids) {
    const t = allData[id];
    const t1Prompt = stripHtml(t.writing?.task1?.prompt || '');
    const t1Model = stripHtml(t.writing?.task1?.modelAnswer || '');
    const t2Prompt = stripHtml(t.writing?.task2?.prompt || '');
    const t2Model = stripHtml(t.writing?.task2?.modelAnswer || '');
    rawDocs.push({ id, title: stripHtml(t.title || `Test ${id}`), t1Prompt, t1Model, t2Prompt, t2Model });
  }

  // Compute corpus IDF across all 44 writing reference docs (22 T1 + 22 T2)
  const docFreq = new Map();
  const totalDocs = rawDocs.length * 2;
  for (const d of rawDocs) {
    for (const txt of [`${d.t1Prompt} ${d.t1Model}`, `${d.t2Prompt} ${d.t2Model}`]) {
      const vec = buildTermVector(txt);
      for (const term of Object.keys(vec)) {
        docFreq.set(term, (docFreq.get(term) || 0) + 1);
      }
    }
  }
  const idfMap = {};
  for (const [term, df] of docFreq.entries()) {
    const idf = Math.log((totalDocs + 1) / (df + 1)) + 1;
    idfMap[term] = Number(idf.toFixed(3));
  }

  const rubrics = {};
  for (const d of rawDocs) {
    // Task 1 facts
    const t1Combined = `${d.t1Prompt}\n${d.t1Model}`;
    const t1Nums = extractStudentNumbers(t1Combined);
    const totalNumCount = t1Nums.percentages.length + t1Nums.otherNumbers.length;
    const kind = detectTask1Kind(d.t1Prompt, totalNumCount);
    const entities = extractTask1Entities(d.t1Prompt, d.t1Model);
    const years = [...new Set(t1Nums.years)].sort((a, b) => a - b);

    let pctBounds = null;
    if (t1Nums.percentages.length >= 2) {
      const vals = t1Nums.percentages.map(p => p.val);
      pctBounds = { min: Math.min(...vals), max: Math.max(...vals), count: vals.length };
    }
    let numBounds = null;
    const meaningfulNums = t1Nums.otherNumbers
      .map(n => n.val)
      .filter(v => !Number.isNaN(v) && v >= 0);
    if (meaningfulNums.length >= 3) {
      numBounds = {
        min: Math.min(...meaningfulNums),
        max: Math.max(...meaningfulNums),
        count: meaningfulNums.length,
      };
    }

    const t1ModelLower = d.t1Model.toLowerCase();
    const t1ModelWords = tokenizeSimple(t1ModelLower);
    const t1Concepts = extractConcepts(t1ModelLower, t1ModelWords);
    const trendCandidates = ['trend_increase', 'trend_decrease', 'trend_stable', 'trend_fluctuate'];
    const trends = kind === 'data' ? trendCandidates.filter(tr => t1Concepts.has(tr)) : [];

    const t1Vec = topVectorEntries(buildTermVector(`${d.t1Prompt} ${d.t1Model}`, idfMap), 75);
    const t2Vec = topVectorEntries(buildTermVector(`${d.t2Prompt} ${d.t2Model}`, idfMap), 85);

    rubrics[d.id] = {
      id: d.id,
      title: d.title,
      task1: {
        kind,
        fp: promptFingerprint(d.t1Prompt),
        entities,
        years,
        pctBounds,
        numBounds,
        isPctChange: /\b(monthly change|percentage change|change in|growth rate|-%|-\d+%)\b/i.test(t1Combined),
        hasNegativePct: /-\d+(?:\.\d+)?%/.test(t1Combined),
        trends,
        vec: t1Vec,
        h5: extractHashes(d.t1Model, 5, 1),
        h3: extractHashes(d.t1Model, 3, 2),
      },
      task2: {
        fp: promptFingerprint(d.t2Prompt),
        vec: t2Vec,
        h5: extractHashes(d.t2Model, 5, 1),
        h3: extractHashes(d.t2Model, 3, 2),
      },
    };
  }

  // Keep only IDF entries that appear in at least one rubric vector to stay compact
  const usedTerms = new Set();
  for (const r of Object.values(rubrics)) {
    Object.keys(r.task1.vec).forEach(k => usedTerms.add(k));
    Object.keys(r.task2.vec).forEach(k => usedTerms.add(k));
  }
  const compactIdf = {};
  for (const k of usedTerms) {
    if (idfMap[k] !== undefined) compactIdf[k] = idfMap[k];
  }

  const outPath = path.join(ROOT, 'api', '_lib', 'writingRubrics.js');
  const code = `// AUTO-GENERATED by scripts/build-writing-rubrics.js — do not hand-edit.
// Compact Layer-1 rubrics for all ${ids.length} IELTS Writing tests (1..12 + u1..u10).
// Regenerate with: node scripts/build-writing-rubrics.js

const { tokenizeSimple } = require('./writingSemantics');

const CORPUS_IDF = ${JSON.stringify(compactIdf)};

const WRITING_RUBRICS = ${JSON.stringify(rubrics)};

function normalizeTitle(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function overlapScore(wordsSet, fp) {
  if (!fp || !fp.length || !wordsSet.size) return 0;
  let hits = 0;
  for (const w of fp) {
    if (wordsSet.has(w)) hits++;
  }
  return hits / fp.length;
}

function findWritingRubric({ testId, testName, task1Prompt, task2Prompt } = {}) {
  if (testId !== undefined && testId !== null && String(testId).trim() !== '') {
    const key = String(testId).trim();
    if (WRITING_RUBRICS[key]) return WRITING_RUBRICS[key];
  }

  if (testName) {
    const norm = normalizeTitle(testName);
    for (const r of Object.values(WRITING_RUBRICS)) {
      if (normalizeTitle(r.title) === norm) return r;
    }
    // Partial match for e.g. "Cambridge 18 Test 1" or "Original Practice Test 3"
    const mCam = norm.match(/(\\d{2})\\s+test\\s+(\\d+)/);
    if (mCam) {
      const book = Number(mCam[1]);
      const num = Number(mCam[2]);
      if (book >= 18 && book <= 20 && num >= 1 && num <= 4) {
        const mapped = String((book - 18) * 4 + num);
        if (WRITING_RUBRICS[mapped]) return WRITING_RUBRICS[mapped];
      }
    }
    const mOrig = norm.match(/(?:original|unique|practice)\\s+(?:practice\\s+)?test\\s+(\\d+)/);
    if (mOrig) {
      const mapped = 'u' + mOrig[1];
      if (WRITING_RUBRICS[mapped]) return WRITING_RUBRICS[mapped];
    }
  }

  // Fallback: match by prompt fingerprint overlap (works even without testId/testName)
  const t1Set = new Set(tokenizeSimple(task1Prompt || ''));
  const t2Set = new Set(tokenizeSimple(task2Prompt || ''));
  let best = null;
  let bestScore = 0;
  for (const r of Object.values(WRITING_RUBRICS)) {
    const s1 = t1Set.size >= 4 ? overlapScore(t1Set, r.task1.fp) : 0;
    const s2 = t2Set.size >= 4 ? overlapScore(t2Set, r.task2.fp) : 0;
    const score = (t1Set.size >= 4 && t2Set.size >= 4) ? Math.max(s1, s2, (s1 + s2) / 2) : Math.max(s1, s2);
    if (score > bestScore) {
      bestScore = score;
      best = r;
    }
  }
  return bestScore >= 0.6 ? best : null;
}

module.exports = { WRITING_RUBRICS, CORPUS_IDF, findWritingRubric };
`;

  fs.writeFileSync(outPath, code, 'utf8');
  const kb = (Buffer.byteLength(code, 'utf8') / 1024).toFixed(1);
  console.log(`Generated ${outPath} (${kb} KB) for ${ids.length} tests.`);
  for (const r of Object.values(rubrics)) {
    console.log(
      r.id.padEnd(4),
      r.task1.kind.padEnd(7),
      'ent:', JSON.stringify(r.task1.entities).slice(0, 48).padEnd(48),
      'yrs:', JSON.stringify(r.task1.years).slice(0, 26).padEnd(26),
      'pct:', r.task1.pctBounds ? `${r.task1.pctBounds.min}-${r.task1.pctBounds.max}%` : '-',
      'num:', r.task1.numBounds ? `${r.task1.numBounds.min}-${r.task1.numBounds.max}` : '-'
    );
  }
}

main();
