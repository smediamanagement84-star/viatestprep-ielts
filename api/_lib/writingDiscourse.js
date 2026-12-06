// api/_lib/writingDiscourse.js
// Deterministic non-AI linguistic & discourse analyzers:
//   Layer 3: Paragraph-level cohesion & topic-jump flow, PEEL / Task 1 role structure,
//            overview data-dump check, Task 2 stance consistency, multi-part prompt
//            completeness, and memorized IELTS template/cliché detection.
//   Layer 4: Dangling subordinate-clause fragments, Task 1 past/future tense alignment
//            against rubric years, 28 non-overlapping IELTS mis-collocation & syntax checks,
//            Band 8+ academic collocation recognition, and vague-word density.

const {
  SEMANTIC_STOPWORDS,
  lightStem,
  extractConcepts,
  semanticKeywordMatch,
  tokenizeSimple,
} = require('./writingSemantics');

// ---------------------------------------------------------------------------
// LAYER 3: DISCOURSE, ARGUMENT STRUCTURE & COHESION
// ---------------------------------------------------------------------------

const ANAPHORIC_AND_FLOW_RX = /\b(this|these|those|such|it|its|they|them|their|he|she|we|which|who|whose|however|nevertheless|nonetheless|conversely|meanwhile|similarly|likewise|furthermore|moreover|additionally|consequently|therefore|thus|hence|accordingly|as a result|in turn|by contrast|in contrast|on the other hand|for example|for instance|specifically|namely|in particular|admittedly|subsequently|afterwards|following this|in addition|overall|instead|otherwise|despite this|yet)\b/i;

const EXPLANATION_RX = /\b(because|since|due to|owing to|as a result|leads to|lead to|led to|results in|result in|causes|cause|caused|enables|enable|allows|allow|means that|therefore|thus|consequently|hence|so that|in order to|thereby|which reduces|which increases|which helps|which limits|stemming from|driven by|attributable to)\b/i;

const EXAMPLE_RX = /\b(for example|for instance|such as|in particular|specifically|namely|to illustrate|a case in point|a prime example|studies show|research indicates|evidence suggests|take .* as an example|in countries like|in cities like)\b/i;

const OVERVIEW_LEAD_RX = /\b(overall|in general|generally speaking|to summarize the data|the most striking feature|it is clear that|it is apparent that|at a glance)\b/i;

const TEMPLATE_CLICHES = [
  'since the dawn of time',
  'every coin has two sides',
  'a hot topic of debate',
  'hotly debated topic',
  'a burning issue',
  'in this modern era of globalization',
  'with the rapid development of science and technology',
  'with the rapid development of technology and society',
  'a double-edged sword',
  'in a nutshell',
  'last but not least',
  'it cannot be denied that',
  'needless to say',
  'beyond a shadow of a doubt',
  'in this day and age',
  'tip of the iceberg',
  'from my point of view',
  'plays a very important role in our daily life',
  'has sparked heated controversy',
  'in the contemporary world we live in',
  'by leaps and bounds',
  'a matter of heated debate',
];

function splitParaSentences(para) {
  return String(para || '')
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => tokenizeSimple(s).length >= 3);
}

function contentStems(text) {
  const out = new Set();
  for (const w of tokenizeSimple(text)) {
    if (w.length < 4 || SEMANTIC_STOPWORDS.has(w)) continue;
    out.add(lightStem(w));
  }
  return out;
}

function setsOverlap(a, b) {
  for (const item of a) {
    if (b.has(item)) return true;
  }
  return false;
}

function computeCohesionFlow(paragraphs) {
  let totalPairs = 0;
  let linkedPairs = 0;
  const lowCohesionParagraphs = [];

  paragraphs.forEach((para, idx) => {
    const sents = splitParaSentences(para);
    if (sents.length < 2) return;

    let paraLinked = 0;
    const paraPairs = sents.length - 1;
    const sentStems = sents.map(s => contentStems(s));
    const sentConcepts = sents.map(s => new Set(extractConcepts(s.toLowerCase(), tokenizeSimple(s)).keys()));

    for (let i = 0; i < paraPairs; i++) {
      totalPairs++;
      const nextSent = sents[i + 1];
      const sharesStem = setsOverlap(sentStems[i], sentStems[i + 1]);
      const sharesConcept = setsOverlap(sentConcepts[i], sentConcepts[i + 1]);
      const hasRef = ANAPHORIC_AND_FLOW_RX.test(nextSent.slice(0, 80));

      if (sharesStem || sharesConcept || hasRef) {
        linkedPairs++;
        paraLinked++;
      }
    }

    const ratio = paraPairs ? paraLinked / paraPairs : 1;
    if (paraPairs >= 3 && ratio < 0.45) {
      lowCohesionParagraphs.push({ index: idx + 1, ratio: Number(ratio.toFixed(2)), sentences: sents.length });
    }
  });

  const cohesionRatio = totalPairs ? Number((linkedPairs / totalPairs).toFixed(3)) : 1;
  const isDisjointed = totalPairs >= 4 && cohesionRatio < 0.45;
  return { totalPairs, linkedPairs, cohesionRatio, lowCohesionParagraphs, isDisjointed };
}

function classifyStance(text) {
  const t = String(text || '').toLowerCase();
  if (!t) return 'neutral';

  const balanced = /\b(partly agree|partially agree|to some extent|both sides have merit|balanced approach|depends on the context|mixed view|equally important|neither wholly|while .* also)\b/.test(t);
  const agree = /\b(i strongly agree|i completely agree|i totally agree|i firmly agree|i fully agree|i agree that|i agree with this|i strongly support|benefits (?:clearly |far |greatly )?outweigh the drawbacks|advantages (?:clearly |far |greatly )?outweigh|largely positive|predominantly positive|overwhelmingly positive|undoubtedly beneficial)\b/.test(t);
  const disagree = /\b(i strongly disagree|i completely disagree|i totally disagree|i firmly disagree|i fully disagree|i disagree that|i disagree with this|i strongly oppose|drawbacks (?:clearly |far |greatly )?outweigh the benefits|disadvantages (?:clearly |far |greatly )?outweigh|largely negative|predominantly negative|overwhelmingly negative|fundamentally flawed)\b/.test(t);

  if (agree && !disagree) return balanced ? 'balanced' : 'agree';
  if (disagree && !agree) return balanced ? 'balanced' : 'disagree';
  if (balanced) return 'balanced';
  return 'neutral';
}

function detectStanceConsistency(paragraphs, isTask1) {
  if (isTask1 || paragraphs.length < 3) {
    return { introStance: 'neutral', conclusionStance: 'neutral', hasStanceContradiction: false };
  }
  const introStance = classifyStance(paragraphs[0]);
  const conclusionStance = classifyStance(paragraphs[paragraphs.length - 1]);
  const hasStanceContradiction =
    (introStance === 'agree' && conclusionStance === 'disagree') ||
    (introStance === 'disagree' && conclusionStance === 'agree');
  return { introStance, conclusionStance, hasStanceContradiction };
}

function analyzeParagraphRoles(paragraphs, isTask1) {
  if (!paragraphs.length) {
    return {
      peelCompleteBodies: 0,
      bodyCount: 0,
      unexplainedBodies: [],
      conclusionHasNewExamples: false,
      overviewDataDump: false,
    };
  }

  if (isTask1) {
    let overviewDataDump = false;
    for (const p of paragraphs) {
      if (OVERVIEW_LEAD_RX.test(p.slice(0, 110))) {
        const pctOrNums = (p.match(/\b\d+(?:\.\d+)?%/g) || []).length;
        const rawNums = (p.match(/\b\d+(?:,\d{3})*(?:\.\d+)?\b/g) || [])
          .filter(n => {
            const v = Number(n.replace(/,/g, ''));
            return !(v >= 1750 && v <= 2100); // exclude years like "between 1970 and 2040"
          }).length;
        if (pctOrNums >= 4 || rawNums >= 6) {
          overviewDataDump = true;
          break;
        }
      }
    }
    return {
      peelCompleteBodies: 0,
      bodyCount: Math.max(0, paragraphs.length - 2),
      unexplainedBodies: [],
      conclusionHasNewExamples: false,
      overviewDataDump,
    };
  }

  // Task 2: inspect body paragraphs for PEEL (Point + Explanation + Example)
  const bodies = paragraphs.length >= 3 ? paragraphs.slice(1, -1) : paragraphs.slice(1);
  let peelCompleteBodies = 0;
  const unexplainedBodies = [];

  bodies.forEach((b, i) => {
    const wc = tokenizeSimple(b).length;
    if (wc < 30) return;
    const hasExplanation = EXPLANATION_RX.test(b);
    const hasExample = EXAMPLE_RX.test(b);
    if (hasExplanation && hasExample) peelCompleteBodies++;
    else if (!hasExplanation && wc >= 40) unexplainedBodies.push(i + 2);
  });

  // Check if conclusion introduces brand-new examples or percentages
  let conclusionHasNewExamples = false;
  if (paragraphs.length >= 3) {
    const last = paragraphs[paragraphs.length - 1];
    const hasNewEx = /\b(for example|for instance|to illustrate|a study by|according to a survey)\b/i.test(last);
    const hasNewPct = /\b\d+(?:\.\d+)?%/.test(last) && !paragraphs.slice(0, -1).some(p => p.includes((last.match(/\b\d+(?:\.\d+)?%/) || [''])[0]));
    conclusionHasNewExamples = hasNewEx || hasNewPct;
  }

  return {
    peelCompleteBodies,
    bodyCount: bodies.length,
    unexplainedBodies,
    conclusionHasNewExamples,
    overviewDataDump: false,
  };
}

function checkMultiPartPrompt(promptText, lowerText, words, isTask1) {
  if (isTask1 || !promptText) return null;
  const rawQuestions = String(promptText).match(/[^.?!]*\?/g) || [];
  const questions = rawQuestions.map(q => q.trim()).filter(q => tokenizeSimple(q).length >= 3);
  if (questions.length < 2) return null;

  const missedParts = [];
  for (const q of questions) {
    const ql = q.toLowerCase();
    // Special high-precision checks for common IELTS two-part second questions
    if (/positive or negative/.test(ql)) {
      const hasEval = /\b(positive|negative|beneficial|harmful|advantageous|detrimental|desirable|undesirable|welcome|worrying|encouraging|concerning)\b/.test(lowerText);
      if (!hasEval) missedParts.push('whether this is a positive or negative development');
      continue;
    }
    if (/\b(why|what are the causes|what are the reasons)\b/.test(ql)) {
      const hasCause = /\b(because|reason|reasons|cause|causes|factor|factors|due to|driven by|stems from|leads to|result of)\b/.test(lowerText);
      if (!hasCause) missedParts.push('the reasons/causes asked in the prompt');
      continue;
    }
    if (/\b(how can|what can be done|what solutions|what measures)\b/.test(ql)) {
      const hasSol = /\b(solution|solutions|measure|measures|should|could|tackle|address|solve|policy|policies|government|encourage|invest|promote)\b/.test(lowerText);
      if (!hasSol) missedParts.push('the solutions/measures asked in the prompt');
      continue;
    }
    // Generic sub-question keyword check via Layer 2 synonym clusters
    const qWords = [...new Set(
      tokenizeSimple(ql).filter(w => w.length >= 4 && !SEMANTIC_STOPWORDS.has(w) && !['people', 'think', 'believe', 'should', 'would', 'could', 'become', 'happening'].includes(w))
    )];
    if (qWords.length >= 2) {
      const match = semanticKeywordMatch(qWords, lowerText, words);
      if (match.coverageRatio === 0) {
        missedParts.push(`"${q.slice(0, 60)}${q.length > 60 ? '...' : ''}"`);
      }
    }
  }

  return {
    questionCount: questions.length,
    missedParts,
    allPartsAddressed: missedParts.length === 0,
  };
}

function detectTemplateCliches(lowerText) {
  const found = [];
  for (const phrase of TEMPLATE_CLICHES) {
    if (lowerText.includes(phrase)) found.push(phrase);
  }
  return found;
}

function analyzeDiscourse({ paragraphs, lowerText, words, promptText, isTask1 }) {
  const flow = computeCohesionFlow(paragraphs);
  const roles = analyzeParagraphRoles(paragraphs, isTask1);
  const stance = detectStanceConsistency(paragraphs, isTask1);
  const multiPart = checkMultiPartPrompt(promptText, lowerText, words, isTask1);
  const cliches = detectTemplateCliches(lowerText);

  return {
    ...flow,
    roles,
    stance,
    multiPart,
    cliches,
    clicheCount: cliches.length,
  };
}

// ---------------------------------------------------------------------------
// LAYER 4: DEEPER LOCAL GRAMMAR, COLLOCATION & LEXICAL PRECISION
// ---------------------------------------------------------------------------

// 28 non-overlapping IELTS mis-collocations & syntax traps (distinct from IELTS_GRAMMAR_PATTERNS)
const MISCOLLOCATIONS = [
  { re: /\b(?:although|though|even though)\b[^.!?]{3,70},\s*but\b/gi, label: '"although ... , but ..." → drop "but"' },
  { re: /\bbecause\b[^.!?]{3,70},\s*so\b/gi, label: '"because ... , so ..." → drop "so"' },
  { re: /\b(?:do|did|doing|does)\s+(?:a\s+)?mistake(?:s)?\b/gi, label: '"do a mistake" → "make a mistake"' },
  { re: /\b(?:make|made|making|makes)\s+(?:a\s+)?research(?:es)?\b/gi, label: '"make research" → "conduct research"' },
  { re: /\b(?:informations|equipments|advices|knowledges|researches|furnitures|homeworks|traffics|pollutions)\b/gi, label: 'uncountable noun pluralized (e.g. "informations" → "information")' },
  { re: /\b(?:emphasize|emphasise|stress)\s+on\b/gi, label: '"emphasize on" → "emphasize"' },
  { re: /\bcope\s+up\s+with\b/gi, label: '"cope up with" → "cope with"' },
  { re: /\bmost\s+of\s+(?:people|students|children|adults|workers|citizens|countries|individuals|parents|governments)\b/gi, label: '"most of people" → "most people" / "most of the people"' },
  { re: /\bon\s+the\s+other\s+side\b/gi, label: '"on the other side" → "on the other hand"' },
  { re: /\bin\s+the\s+conclusion\b/gi, label: '"in the conclusion" → "in conclusion"' },
  { re: /\b(?:every|each)\s+(?:people|students|children|countries|individuals|persons|citizens|workers|governments|companies|problems|years)\b/gi, label: 'plural noun after "every/each" → use singular' },
  { re: /\bloose\s+(?:weight|jobs?|money|time|interest|control|focus|touch|their|his|her|our)\b/gi, label: '"loose" → "lose"' },
  { re: /\b(?:will|can|could|may|might|should|would|to)\s+effect\b/gi, label: '"effect" (verb misuse) → "affect"' },
  { re: /\baffect\s+on\b/gi, label: '"affect on" → "affect" / "have an effect on"' },
  { re: /\b(?:big|huge)\s+(?:increase|decrease|rise|fall|drop|decline|growth)\b/gi, label: '"big increase/drop" → "sharp/substantial increase/decline"' },
  { re: /\b(?:make|made|do|did)\s+(?:a\s+)?crime(?:s)?\b/gi, label: '"make/do a crime" → "commit a crime"' },
  { re: /\b(?:do|did|doing)\s+(?:an?\s+)?effort(?:s)?\b/gi, label: '"do an effort" → "make an effort"' },
  { re: /\bgive\s+an\s+advice\b/gi, label: '"give an advice" → "give advice"' },
  { re: /\bget\s+a\s+solution\b/gi, label: '"get a solution" → "find a solution"' },
  { re: /\bin\s+nowadays\b/gi, label: '"in nowadays" → "nowadays"' },
  { re: /\bfrom\s+my\s+side\b/gi, label: '"from my side" → "in my view"' },
  { re: /\b(?:huge|large|great|big)\s+amount\s+of\s+(?:people|students|children|cars|vehicles|countries|jobs|workers|citizens|individuals)\b/gi, label: '"amount of" with countable noun → "number of"' },
  { re: /\bone\s+of\s+the\s+(?:main|major|key|biggest|largest|most\s+important|primary|best|worst)?\s*(?:reason|problem|factor|advantage|disadvantage|country|issue|solution|benefit|cause|challenge|example)\b(?!\s+(?:is|was)\s+not|\s*[a-z]*s\b)/gi, label: '"one of the" + singular noun → use plural' },
  { re: /\b(?:in|from|to|of)\s+(?:UK|US|USA)\b/g, label: 'missing "the" before UK/US/USA' },
  { re: /\bexplain\s+about\b/gi, label: '"explain about" → "explain"' },
  { re: /\brequest\s+for\b/gi, label: '"request for" (verb) → "request"' },
  { re: /\benter\s+into\s+(?:the\s+)?(?:room|building|library|school|university|market|workforce)\b/gi, label: '"enter into" → "enter"' },
  { re: /\bmore\s+preferable\b/gi, label: '"more preferable" → "preferable"' },
];

// Genuine high-band IELTS academic collocations (Band 7.5–9 lexical precision credit)
const HIGH_BAND_COLLOCATIONS = [
  'upward trajectory', 'downward trajectory', 'steep decline', 'steep climb', 'pronounced increase',
  'pronounced upward', 'marginal drop', 'marginal increase', 'stark contrast', 'sharp contrast',
  'accounted for', 'accounting for', 'disproportionate share', 'remained stagnant', 'levelled off',
  'leveled off', 'peaked at', 'bottomed out', 'narrowly ahead', 'lagged behind', 'steady climb',
  'mitigate the', 'exacerbate the', 'alleviate the', 'allocate resources', 'allocate funding',
  'tangible benefits', 'curb emissions', 'foster innovation', 'bridge the gap', 'detrimental impact',
  'detrimental effect', 'adverse effect', 'adverse impact', 'outweigh the drawbacks',
  'outweigh the benefits', 'long-term viability', 'pressing issue', 'pressing challenge',
  'viable alternative', 'empirical evidence', 'infant mortality', 'life expectancy',
  'greenhouse gas', 'finite resources', 'public expenditure', 'social cohesion',
  'demographic shift', 'urban sprawl', 'carbon footprint', 'renewable sources',
  'sedentary lifestyle', 'preventive measures', 'mental wellbeing', 'mental well-being',
  'digital literacy', 'critical thinking', 'economic resilience', 'living standards',
  'quality of life', 'wide disparity', 'marked difference', 'slight dip', 'rapid expansion',
  'extensive redevelopment', 'community space', 'self-service', 'societal relevance',
  'intellectual ambition', 'public funding', 'sustainable energy', 'global challenges',
];

const VAGUE_WORDS = new Set(['thing', 'things', 'stuff', 'nice', 'good', 'bad', 'big', 'small', 'very', 'really', 'lot', 'lots']);

const SUBORDINATOR_START_RX = /^(?:although|though|even though|because|since|whereas|while|unless|whenever|wherever)\b/i;
const FRAGMENT_EXAMPLE_RX = /^(?:for example|for instance|such as|including|especially)\b/i;
const FINITE_VERB_RX = /\b(is|are|was|were|be|been|has|have|had|do|does|did|can|could|will|would|shall|should|may|might|must|[a-z]{3,}ed|[a-z]{3,}es|rose|fell|grew|went|came|took|made|gave|saw|became|found|spent|stood|show|shows|lead|leads|cause|causes|help|helps|play|plays|need|needs|make|makes|allow|allows|enable|enables|provide|provides|create|creates|reduce|reduces|increase|increases|decrease|decreases|remain|remains|account|accounts)\b/i;

function detectFragments(sentences) {
  const fragments = [];
  for (const s of sentences) {
    const trimmed = s.trim();
    const wc = tokenizeSimple(trimmed).length;
    if (wc < 3 || wc > 14) continue;

    // 1. Standalone subordinate clause without comma separating a main clause
    if (SUBORDINATOR_START_RX.test(trimmed) && !trimmed.includes(',')) {
      fragments.push(trimmed);
      continue;
    }
    // 2. Verbless "For example, cars and buses." / "Such as traffic and smog."
    if (FRAGMENT_EXAMPLE_RX.test(trimmed) && !FINITE_VERB_RX.test(trimmed)) {
      fragments.push(trimmed);
    }
  }
  return fragments.slice(0, 4);
}

const PAST_REPORT_VERBS_RX = /\b(was|were|had|rose|fell|grew|increased|decreased|dropped|declined|peaked|remained|reached|accounted|surpassed|overtook|spent|stood|started|ended|climbed|experienced|recorded|surged|fluctuated|replaced|converted|demolished|removed|relocated|built|constructed|moved|expanded|transformed|modernised|modernized|lagged|exceeded|doubled|tripled|halved|dipped|slumped|plummeted|began)\b/gi;
const FUTURE_PROJECTION_RX = /\b(will\s+[a-z]+|is\s+projected|are\s+projected|projected\s+to|is\s+predicted|are\s+predicted|predicted\s+to|is\s+expected|are\s+expected|expected\s+to|forecast|is\s+anticipated|are\s+anticipated|anticipated\s+to|likely\s+to|set\s+to|estimated\s+to)\b/gi;

function checkTask1TenseAlignment(lowerText, words, isTask1, rubricTask1) {
  if (!isTask1 || !rubricTask1 || words.length < 60) return null;
  const years = Array.isArray(rubricTask1.years) ? rubricTask1.years : [];
  if (!years.length || rubricTask1.kind === 'process') return null;

  const currentYear = 2025;
  const maxYear = Math.max(...years);
  const minYear = Math.min(...years);
  const pastHits = (lowerText.match(PAST_REPORT_VERBS_RX) || []).length;
  const futureHits = (lowerText.match(FUTURE_PROJECTION_RX) || []).length;

  let issue = null;
  let accurateDualTense = false;

  if (maxYear < currentYear && rubricTask1.kind === 'data') {
    if (futureHits >= 2) {
      issue = `Tense mismatch: this chart covers past years (${minYear}–${maxYear}), yet future/projection tense was used (${futureHits}×). Use simple past tense for completed timeframes.`;
    } else if (pastHits <= 1) {
      issue = `Tense check: this chart covers past data (${minYear}–${maxYear}), so report trends using past simple verbs (e.g., "rose", "declined", "accounted for").`;
    }
  } else if (maxYear >= currentYear + 2 && minYear < currentYear) {
    if (futureHits === 0) {
      issue = `Missing projection tense: this chart extends into the future (${maxYear}), so shift to future/prediction forms (e.g., "is projected to", "will rise", "is expected to") for later years.`;
    } else if (pastHits >= 3 && futureHits >= 1) {
      accurateDualTense = true;
    }
  }

  return { pastHits, futureHits, issue, accurateDualTense };
}

function analyzeDeepLanguage({ text, lowerText, words, sentences, isTask1, rubricTask1 }) {
  const miscollocations = [];
  for (const pat of MISCOLLOCATIONS) {
    const matches = text.match(pat.re);
    if (matches && matches.length > 0) {
      miscollocations.push({ label: pat.label, count: matches.length, sample: matches[0].trim() });
    }
  }
  const miscollocationCount = miscollocations.reduce((sum, m) => sum + m.count, 0);

  const highBandCollocations = [];
  for (const col of HIGH_BAND_COLLOCATIONS) {
    if (lowerText.includes(col)) highBandCollocations.push(col);
  }

  const fragments = detectFragments(sentences);
  const tenseCheck = checkTask1TenseAlignment(lowerText, words, isTask1, rubricTask1);

  let vagueCount = 0;
  for (const w of words) {
    if (VAGUE_WORDS.has(w)) vagueCount++;
  }
  const vagueDensity = words.length ? Number(((vagueCount / words.length) * 100).toFixed(2)) : 0;

  return {
    miscollocations,
    miscollocationCount,
    highBandCollocations: highBandCollocations.slice(0, 10),
    highBandCollocationCount: highBandCollocations.length,
    fragments,
    fragmentCount: fragments.length,
    tenseCheck,
    vagueCount,
    vagueDensity,
  };
}

module.exports = {
  analyzeDiscourse,
  analyzeDeepLanguage,
};
