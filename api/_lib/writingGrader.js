// Rule-based (non-AI) IELTS Writing scorer. No LLM/external API calls —
// every score and remark is computed from measurable text & prompt signals
// (word count, paragraph balance, cohesive-device variety/overuse, lexical
// repetition & upgrades, sentence complexity, grammar/punctuation hits, and
// prompt coverage/question-type alignment) mapped against the public IELTS
// Writing band descriptors: Task Achievement/Response, Coherence & Cohesion,
// Lexical Resource, and Grammatical Range & Accuracy.
// Layer 1 (per-test rubrics, TF-IDF cosine similarity, model-copy & Task 1 fact checks)
// and Layer 2 (IELTS synonym & paraphrase concept clusters) run locally with zero AI calls.

const {
  semanticKeywordMatch,
  computeSemanticCosineSimilarity,
  detectModelCopy,
  verifyTask1Facts,
} = require('./writingSemantics');
const { CORPUS_IDF, findWritingRubric } = require('./writingRubrics');
const { analyzeDiscourse, analyzeDeepLanguage } = require('./writingDiscourse');

function cleanText(text) {
  if (!text) return '';
  let cleaned = String(text)
    .replace(/<p\b[^>]*>/gi, '')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  cleaned = cleaned
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"');

  return cleaned;
}

function tokenizeWords(text) {
  return (text.toLowerCase().match(/[a-z']+/g) || []).filter(w => w.length > 0);
}

function splitSentences(text) {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'(a-z])/)
    .map(s => s.trim())
    .filter(Boolean);
}

function splitParagraphs(text) {
  const byBlank = text
    .split(/\n\s*\n|\r\n\s*\r\n/)
    .map(p => p.trim())
    .filter(p => p.length > 0);
  if (byBlank.length >= 2) return byBlank;

  const bySingle = text
    .split(/\r?\n/)
    .map(p => p.trim())
    .filter(p => p.length > 0);
  return bySingle.length >= 2 ? bySingle : byBlank;
}

function countPhraseOccurrences(lowerText, phrases) {
  const counts = {};
  let total = 0;
  phrases.forEach(p => {
    const re = new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g');
    const m = lowerText.match(re);
    if (m) {
      counts[p] = m.length;
      total += m.length;
    }
  });
  return { total, counts };
}

const LINKERS = {
  addition: ['moreover', 'furthermore', 'in addition', 'additionally', 'besides', 'coupled with', 'as well as', 'not only', 'but also', 'what is more'],
  contrast: ['however', 'nevertheless', 'nonetheless', 'on the other hand', 'in contrast', 'whereas', 'although', 'despite', 'conversely', 'by contrast', 'alternatively', 'on the contrary', 'in spite of', 'even though'],
  cause_effect: ['therefore', 'thus', 'consequently', 'as a result', 'hence', 'as a consequence', 'owing to', 'due to', 'on account of', 'results in', 'leads to'],
  sequence: ['firstly', 'secondly', 'thirdly', 'finally', 'to begin with', 'subsequently', 'meanwhile', 'first of all', 'lastly'],
  example: ['for example', 'for instance', 'such as', 'namely', 'to illustrate', 'particularly', 'specifically'],
  summary: ['in conclusion', 'to conclude', 'overall', 'to summarize', 'to sum up', 'in summary'],
};
const ALL_LINKERS = Object.values(LINKERS).flat();

const LINKER_ALTERNATIVES = {
  moreover: 'in addition, furthermore, what is more',
  furthermore: 'in addition, moreover, equally importantly',
  however: 'nevertheless, conversely, on the other hand',
  therefore: 'consequently, thus, as a result',
  also: 'additionally, furthermore, as well',
  besides: 'in addition, furthermore, moreover',
  'for example': 'for instance, to illustrate, such as',
  'on the other hand': 'conversely, in contrast, nevertheless',
  'as a result': 'consequently, therefore, hence',
  firstly: 'to begin with, in the first place',
  secondly: 'furthermore, in addition to this',
};

const OPINION_MARKERS = [
  'i believe', 'in my opinion', 'i think', 'i agree', 'i disagree',
  'from my perspective', 'this essay will argue', 'this essay will discuss',
  'it is my view', 'in my view', 'i would argue', 'from my point of view',
  'i contend', 'i strongly believe', 'in my judgment'
];
const CONCLUSION_MARKERS = ['in conclusion', 'to conclude', 'to summarize', 'to sum up', 'overall,', 'in summary'];
const OVERVIEW_MARKERS = ['overall', 'in general', 'to summarize the data', 'the most striking feature', 'it is clear that', 'it is apparent that', 'manifestly', 'clearly', 'at a glance'];
const DATA_VOCAB = [
  'percent', '%', 'proportion', 'majority', 'minority', 'figure', 'chart', 'graph', 'table', 'diagram',
  'compared to', 'in comparison', 'whereas', 'similarly', 'likewise', 'by contrast', 'respectively',
  'increase', 'decrease', 'rise', 'fall', 'fluctuate', 'peak', 'decline', 'grow', 'drop', 'surge',
  'plummet', 'remain stable', 'level off', 'higher than', 'lower than', 'twice as', 'overtake'
];
const COMPARISON_VOCAB = [
  'compared to', 'in comparison', 'whereas', 'while', 'by contrast', 'conversely',
  'higher than', 'lower than', 'more than', 'less than', 'greater than',
  'twice as', 'respectively', 'outnumbered', 'exceeded', 'similarly', 'likewise'
];
const EVIDENCE_MARKERS = [
  'for example', 'for instance', 'such as', 'to illustrate', 'research', 'studies',
  'evidence', 'statistics', 'survey', 'according to', 'this means', 'consequently', 'as a result'
];

const INFORMAL_REPLACEMENTS = {
  "don't": 'do not', "can't": 'cannot', "won't": 'will not', "isn't": 'is not',
  "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not',
  "shouldn't": 'should not', "wouldn't": 'would not', "couldn't": 'could not',
  "it's": 'it is', "that's": 'that is', "there's": 'there is',
  "i'm": 'I am', "we're": 'we are', "they're": 'they are',
  gonna: 'going to', wanna: 'want to', kinda: 'somewhat',
  'a lot of': 'numerous / a considerable number of',
  'lots of': 'a substantial amount of',
  stuff: 'items / aspects',
  thing: 'factor / issue',
  things: 'factors / aspects',
  guy: 'person / individual',
  guys: 'individuals',
  'every coin has two sides': 'this issue has both merits and drawbacks',
  'in a nutshell': 'in summary',
};
const INFORMAL_WORDS = Object.keys(INFORMAL_REPLACEMENTS);

const WEAK_PHRASE_UPGRADES = {
  'nowadays': 'in contemporary society / in recent decades',
  'now a days': 'in contemporary society',
  'more and more': 'an increasing number of / increasingly',
  'pros and cons': 'advantages and drawbacks / merits and limitations',
  'last but not least': 'finally / an equally significant point is',
  'very good': 'highly beneficial / advantageous / effective',
  'very bad': 'severely detrimental / harmful / counterproductive',
  'very important': 'crucial / paramount / indispensable',
  'big problem': 'pressing issue / major challenge',
  'in my opinion i think': 'I believe / in my view (avoid doubling both)',
  'all in all': 'in conclusion / on balance',
};

const WORD_UPGRADES = {
  important: ['crucial', 'paramount', 'vital', 'essential'],
  good: ['beneficial', 'advantageous', 'effective', 'positive'],
  bad: ['detrimental', 'harmful', 'adverse', 'counterproductive'],
  big: ['substantial', 'significant', 'considerable', 'major'],
  small: ['minimal', 'marginal', 'modest', 'limited'],
  people: ['individuals', 'citizens', 'members of society', 'the public'],
  problem: ['issue', 'challenge', 'obstacle', 'concern'],
  problems: ['issues', 'challenges', 'difficulties', 'drawbacks'],
  help: ['facilitate', 'assist', 'support', 'enable'],
  helps: ['facilitates', 'supports', 'enables', 'fosters'],
  use: ['utilize', 'adopt', 'employ', 'apply'],
  many: ['numerous', 'a wide range of', 'countless'],
  very: ['highly', 'remarkably', 'considerably', 'exceptionally'],
  think: ['argue', 'contend', 'maintain', 'believe'],
  get: ['obtain', 'acquire', 'gain', 'achieve'],
  make: ['generate', 'create', 'foster', 'produce'],
  show: ['demonstrate', 'illustrate', 'indicate', 'reveal'],
  shows: ['demonstrates', 'illustrates', 'indicates', 'highlights'],
  change: ['transform', 'shift', 'alter', 'modify'],
  improve: ['enhance', 'strengthen', 'elevate', 'advance'],
  increase: ['escalate', 'surge', 'expand', 'rise'],
  decrease: ['decline', 'diminish', 'curb', 'reduce'],
  society: ['the community', 'the general public', 'modern society'],
  government: ['authorities', 'policymakers', 'the state'],
  governments: ['authorities', 'policymakers', 'national leaders'],
  children: ['youths', 'adolescents', 'young learners'],
  students: ['learners', 'undergraduates', 'pupils'],
  money: ['financial resources', 'funding', 'capital'],
  job: ['employment', 'career', 'occupation'],
  jobs: ['employment opportunities', 'careers', 'occupations'],
  technology: ['digital innovation', 'automation', 'modern tools'],
  country: ['nation', 'state', 'region'],
  countries: ['nations', 'states', 'economies'],
  work: ['employment', 'labour', 'professional duties'],
  learn: ['acquire', 'master', 'develop'],
  world: ['globe', 'international community', 'modern era'],
};

const STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'to', 'of', 'in', 'on', 'at', 'for', 'with', 'as', 'by', 'that', 'this', 'these', 'those',
  'it', 'its', 'i', 'we', 'they', 'he', 'she', 'you', 'their', 'his', 'her', 'my', 'our', 'your',
  'not', 'no', 'do', 'does', 'did', 'has', 'have', 'had', 'will', 'would', 'can', 'could',
  'should', 'may', 'might', 'must', 'from', 'into', 'than', 'so', 'if', 'because', 'which',
  'who', 'whom', 'what', 'when', 'where', 'while', 'also', 'more', 'most', 'some', 'many',
  'such', 'only', 'very', 'there', 'here', 'about', 'other', 'each', 'them', 'then', 'over',
]);

const PROMPT_STOPWORDS = new Set([
  ...STOPWORDS,
  'people', 'believe', 'think', 'argue', 'agree', 'disagree', 'extent', 'discuss',
  'both', 'views', 'give', 'opinion', 'advantages', 'disadvantages', 'outweigh',
  'causes', 'problems', 'solutions', 'reasons', 'measures', 'nowadays', 'modern',
  'society', 'write', 'topic', 'essay', 'following', 'whether', 'better', 'best',
  'make', 'made', 'take', 'become', 'often', 'every', 'always', 'never', 'chart',
  'graph', 'table', 'diagram', 'shows', 'information', 'summarise', 'summarize',
  'main', 'features', 'comparisons', 'relevant', 'below', 'given', 'percent', 'percentage',
]);

function clampBand(x) {
  return Math.min(9.0, Math.max(1.0, Math.round(x * 2) / 2));
}

function trigramSimilarity(textA, textB) {
  const wA = tokenizeWords(cleanText(textA || ''));
  const wB = tokenizeWords(cleanText(textB || ''));
  if (wA.length < 15 || wB.length < 15) return 0;
  const normA = wA.join(' ');
  const normB = wB.join(' ');
  if (normA === normB) return 1;
  const setA = new Set();
  const setB = new Set();
  for (let i = 0; i <= wA.length - 3; i++) setA.add(`${wA[i]} ${wA[i + 1]} ${wA[i + 2]}`);
  for (let i = 0; i <= wB.length - 3; i++) setB.add(`${wB[i]} ${wB[i + 1]} ${wB[i + 2]}`);
  let overlap = 0;
  setA.forEach(g => { if (setB.has(g)) overlap++; });
  const minSize = Math.min(setA.size, setB.size);
  return minSize > 0 ? overlap / minSize : 0;
}

function combineBands(bands) {
  const avg = bands.reduce((a, b) => a + b, 0) / bands.length;
  const rem = +(avg - Math.floor(avg)).toFixed(3);
  let combined;
  if (rem === 0 || rem === 0.5) combined = avg;
  else if (rem === 0.25) combined = Math.floor(avg) + 0.5;
  else if (rem === 0.75) combined = Math.floor(avg) + 1;
  else combined = Math.round(avg * 2) / 2;
  return clampBand(combined);
}

const ACADEMIC_WORDS = new Set([
  'analyse', 'analysis', 'approach', 'assess', 'assessment', 'assume', 'assumption', 'authority', 'benefit', 'concept',
  'consistent', 'context', 'create', 'creation', 'data', 'definition', 'derive', 'distribute', 'distribution', 'economic',
  'environment', 'establish', 'estimate', 'evident', 'evidence', 'factor', 'financial', 'formula', 'function', 'identify',
  'income', 'indicate', 'indication', 'individual', 'interpret', 'interpretation', 'involve', 'issue', 'method', 'occur',
  'occurrence', 'percent', 'percentage', 'period', 'policy', 'principle', 'procedure', 'process', 'require', 'requirement',
  'research', 'respond', 'response', 'role', 'section', 'sector', 'significant', 'significance', 'similar', 'similarity',
  'source', 'specific', 'structure', 'theory', 'variable', 'achieve', 'achievement', 'acquire', 'acquisition', 'administer',
  'administration', 'affect', 'alternative', 'aspect', 'assist', 'assistance', 'category', 'chapter', 'commission', 'community',
  'complex', 'complexity', 'compromise', 'conclude', 'conclusion', 'conduct', 'consequence', 'construct', 'construction',
  'consumer', 'credit', 'culture', 'cultural', 'design', 'distinct', 'distinction', 'element', 'evaluate', 'evaluation',
  'feature', 'final', 'focus', 'impact', 'invest', 'investment', 'maintenance', 'normal', 'obtain', 'participate',
  'participation', 'perceive', 'perception', 'positive', 'potential', 'previous', 'primary', 'purchase', 'range', 'region',
  'regulate', 'regulation', 'relevant', 'relevance', 'resource', 'restrict', 'restriction', 'secure', 'security', 'select',
  'site', 'strategy', 'strategic', 'survey', 'text', 'tradition', 'traditional', 'transfer', 'circumstance', 'compensate',
  'compensation', 'component', 'consent', 'considerable', 'constant', 'constrain', 'constraint', 'contribute', 'contribution',
  'convene', 'convention', 'coordinate', 'coordination', 'core', 'corporate', 'correspond', 'corresponding', 'criteria',
  'deduce', 'deduction', 'demonstrate', 'demonstration', 'document', 'dominate', 'emphasis', 'emphasise', 'ensure', 'exclude',
  'framework', 'fund', 'illustrate', 'illustration', 'immigrate', 'immigration', 'imply', 'implication', 'initial', 'instance',
  'integrate', 'integration', 'justify', 'justification', 'layer', 'link', 'locate', 'location', 'maximize', 'maximum',
  'minority', 'negative', 'outcome', 'partner', 'partnership', 'philosophy', 'physical', 'proportion', 'publish', 'react',
  'reaction', 'register', 'rely', 'reliance', 'remove', 'scheme', 'sequence', 'shift', 'specify', 'sufficient', 'task',
  'technical', 'technique', 'technology', 'valid', 'validity', 'volume', 'substantial', 'inevitable', 'fundamental',
  'paramount', 'mitigate', 'exacerbate', 'advocate', 'indispensable', 'profound', 'allocation', 'phenomenon', 'imperative',
  'detrimental', 'prevalent', 'implementation', 'predominantly', 'subsequently', 'conducive', 'unprecedented', 'facilitate',
  'undermine', 'alleviate', 'perpetuate', 'contentious', 'viable', 'socioeconomic', 'crucial', 'beneficial', 'essential'
]);

const COMMON_TYPOS = {
  accomodate: 'accommodate', accomodation: 'accommodation', acheive: 'achieve', acrosss: 'across',
  adress: 'address', agressive: 'aggressive', alot: 'a lot', ammount: 'amount', aparment: 'apartment',
  apparantly: 'apparently', appearence: 'appearance', arguement: 'argument', assigment: 'assignment',
  basicly: 'basically', becuase: 'because', beacuse: 'because', begining: 'beginning', beleive: 'believe',
  belive: 'believe', benifit: 'benefit', benifits: 'benefits', bussiness: 'business', buisness: 'business',
  calender: 'calendar', catagory: 'category', cemetary: 'cemetery', changable: 'changeable',
  childrens: 'children', collegue: 'colleague', comming: 'coming', commitee: 'committee',
  commited: 'committed', comparision: 'comparison', completly: 'completely', concious: 'conscious',
  consistant: 'consistent', continous: 'continuous', countires: 'countries', countrys: 'countries',
  critisize: 'criticize', definately: 'definitely', definitly: 'definitely', dependant: 'dependent',
  desireable: 'desirable', develope: 'develop', developement: 'development', diffrence: 'difference',
  diffrent: 'different', dilema: 'dilemma', disapoint: 'disappoint', dissapoint: 'disappoint',
  disapear: 'disappear', disasterous: 'disastrous', efficent: 'efficient', embarass: 'embarrass',
  enviroment: 'environment', environement: 'environment', enviromental: 'environmental',
  equipments: 'equipment', especialy: 'especially', exagerate: 'exaggerate', excede: 'exceed',
  excelent: 'excellent', existance: 'existence', expereince: 'experience', experiance: 'experience',
  explaination: 'explanation', familiy: 'family', finaly: 'finally', foriegn: 'foreign',
  foward: 'forward', freind: 'friend', fullfill: 'fulfill', goverment: 'government',
  governement: 'government', grammer: 'grammar', greatful: 'grateful', guarentee: 'guarantee',
  hapiness: 'happiness', harrass: 'harass', heighth: 'height', imediately: 'immediately',
  immediatly: 'immediately', importent: 'important', incidently: 'incidentally', independant: 'independent',
  informations: 'information', inteligence: 'intelligence', intresting: 'interesting',
  knowlege: 'knowledge', knowledges: 'knowledge', langage: 'language', languge: 'language',
  leasure: 'leisure', liesure: 'leisure', maintainance: 'maintenance', managment: 'management',
  millenium: 'millennium', miniscule: 'minuscule', mispell: 'misspell', neccessary: 'necessary',
  necesary: 'necessary', nieghbour: 'neighbour', noticable: 'noticeable', occassion: 'occasion',
  occured: 'occurred', occurence: 'occurrence', ocurr: 'occur', oportunity: 'opportunity',
  oppertunity: 'opportunity', orignal: 'original', parliment: 'parliament', particulary: 'particularly',
  pepole: 'people', poeple: 'people', peoples: 'people', persistant: 'persistent',
  personaly: 'personally', phychology: 'psychology', playes: 'plays', politican: 'politician',
  poluution: 'pollution', polution: 'pollution', posession: 'possession', posible: 'possible',
  prefered: 'preferred', presure: 'pressure', prevelant: 'prevalent', priviledge: 'privilege',
  probaly: 'probably', profesional: 'professional', programing: 'programming', publically: 'publicly',
  realy: 'really', recieve: 'receive', reccomend: 'recommend', recomend: 'recommend',
  refered: 'referred', relevent: 'relevant', religous: 'religious', rember: 'remember',
  researches: 'research', responce: 'response', responsability: 'responsibility', rythm: 'rhythm',
  scedule: 'schedule', secratary: 'secretary', seperate: 'separate', similer: 'similar',
  similiar: 'similar', sinceerly: 'sincerely', societys: 'society', speach: 'speech',
  studnet: 'student', studnets: 'students', sucess: 'success', sucessfull: 'successful',
  succesful: 'successful', suprise: 'surprise', tecnology: 'technology', technolgy: 'technology',
  teh: 'the', tendancy: 'tendency', therefoe: 'therefore', thier: 'their', tommorow: 'tomorrow',
  tounge: 'tongue', traditionnal: 'traditional', truely: 'truly', unfortunatly: 'unfortunately',
  untill: 'until', usualy: 'usually', vaccuum: 'vacuum', vegitable: 'vegetable',
  vehical: 'vehicle', wether: 'whether', wich: 'which', wierd: 'weird', womens: 'women',
  writen: 'written', writting: 'writing', advices: 'advice', mens: 'men'
};

const ENGLISH_FUNCTION_WORDS = new Set([
  'the', 'of', 'to', 'and', 'a', 'an', 'in', 'is', 'that', 'for', 'it', 'as', 'was', 'with',
  'be', 'on', 'by', 'are', 'not', 'this', 'from', 'or', 'have', 'at', 'they', 'we', 'can',
  'will', 'has', 'more', 'which', 'but', 'all', 'been', 'were', 'their', 'than', 'also',
  'into', 'its', 'one', 'there', 'would', 'should', 'could', 'about', 'when', 'who', 'what',
  'so', 'if', 'while', 'such', 'may', 'these', 'those', 'between', 'through', 'during',
  'over', 'under', 'because', 'although', 'however', 'therefore', 'most', 'many', 'some',
  'both', 'each', 'other', 'only', 'then', 'had', 'do', 'does', 'did', 'i', 'my', 'our', 'you'
]);

const CHAT_SLANG_WORDS = [
  'u', 'ur', 'pls', 'plz', 'btw', 'omg', 'lol', 'lmao', 'idk', 'tbh', 'imo', 'imho',
  'bro', 'dude', 'cuz', 'tho', 'thru', 'gotta', 'sorta', 'nope', 'yep', 'yeah', 'ok', 'okay'
];

const IELTS_GRAMMAR_PATTERNS = [
  { re: /\bmore\s+(better|easier|harder|faster|higher|lower|bigger|smaller|cheaper|worse|older|younger)\b/gi, label: 'double comparative' },
  { re: /\bmost\s+(best|worst|easiest|hardest|highest|lowest|biggest|smallest)\b/gi, label: 'double superlative' },
  { re: /\bdiscuss\s+about\b/gi, label: '"discuss about" → "discuss"' },
  { re: /\bdespite\s+of\b/gi, label: '"despite of" → "despite" / "in spite of"' },
  { re: /\baccording\s+to\s+me\b/gi, label: '"according to me" → "in my opinion"' },
  { re: /\bcan\s+able\s+to\b/gi, label: '"can able to" → "can" / "is able to"' },
  { re: /\b(did\s+not|didn't)\s+(went|came|did|had|was|were|saw|made|took|gave|became|found)\b/gi, label: 'past tense after "did not"' },
  { re: /\b(everybody|everyone|someone|somebody|nobody|anybody|anyone)\s+(are|were|have)\b/gi, label: 'singular indefinite pronoun agreement' },
  { re: /\bthere\s+(is|was)\s+(many|several|numerous|few|two|three|four|five|various)\b/gi, label: '"there is" with plural noun' },
  { re: /\bthere\s+(are|were)\s+(much|a\s+little|less)\b/gi, label: '"there are" with uncountable noun' },
  { re: /\b(much|less)\s+(people|students|children|countries|cars|jobs|problems|things|years|individuals)\b/gi, label: '"much/less" with countable plural' },
  { re: /\bcomprise\s+of\b/gi, label: '"comprise of" → "comprise" / "consist of"' },
  { re: /\bdepend\s+of\b/gi, label: '"depend of" → "depend on"' },
  { re: /\breason\s+is\s+because\b/gi, label: '"reason is because" → "reason is that"' },
  { re: /\b(return\s+back|repeat\s+again|revert\s+back)\b/gi, label: 'redundant phrasing' },
  { re: /\ba\s+(apple|orange|umbrella|hour|honest|important|increase|issue|essay|idea|effect|impact|example|advantage|economy|environment|education|opportunity|individual|urban|average)\b/gi, label: '"a" before vowel sound → "an"' },
  { re: /\ban\s+(university|european|useful|unique|united|book|car|person|student|government|country|problem|solution|chart|graph|table|number|year|major|significant)\b/gi, label: '"an" before consonant sound → "a"' },
];

const ALLOWED_ACRONYMS = new Set(['IELTS', 'UNESCO', 'OECD', 'COVID', 'ASEAN', 'BRICS', 'UNICEF', 'WHO', 'NASA', 'GDP', 'STEM', 'USA', 'UK', 'UAE']);

function analyzeIntegrity(text, words, sentences, promptText) {
  const totalWords = words.length;
  // 1. Gibberish / keyboard mash check
  let gibberishTokens = 0;
  let functionWords = 0;
  words.forEach(w => {
    if (ENGLISH_FUNCTION_WORDS.has(w)) functionWords++;
    const hasVowel = /[aeiouy]/.test(w);
    if (
      (w.length >= 4 && !hasVowel) ||
      /[bcdfghjklmnpqrstvwxyz]{6,}/.test(w) ||
      /(.)\1{3,}/.test(w) ||
      w.length >= 24
    ) {
      gibberishTokens++;
    }
  });
  const gibberishRatio = totalWords ? gibberishTokens / totalWords : 0;
  const functionWordRatio = totalWords ? functionWords / totalWords : 0;
  const isGibberish = Boolean(
    totalWords >= 10 &&
    (gibberishRatio >= 0.22 || (totalWords >= 20 && functionWordRatio < 0.14))
  );

  // 2. Verbatim prompt copying (5-gram sliding window — official IELTS deducts copied rubric words)
  let copiedPromptWords = 0;
  const promptWords = tokenizeWords(cleanText(promptText || ''));
  if (promptWords.length >= 5 && totalWords >= 5) {
    const promptNgrams = new Set();
    for (let i = 0; i <= promptWords.length - 5; i++) {
      promptNgrams.add(promptWords.slice(i, i + 5).join(' '));
    }
    const copiedIndices = new Set();
    for (let i = 0; i <= totalWords - 5; i++) {
      const gram = words.slice(i, i + 5).join(' ');
      if (promptNgrams.has(gram)) {
        for (let k = i; k < i + 5; k++) copiedIndices.add(k);
      }
    }
    copiedPromptWords = copiedIndices.size;
  }
  const promptCopyRatio = totalWords ? copiedPromptWords / totalWords : 0;
  const isHeavyPromptCopy = Boolean(copiedPromptWords >= 20 && promptCopyRatio >= 0.35);

  // 3. Copy-pasted / looped sentence & 4-gram spam check
  const normSentences = sentences
    .map(s => tokenizeWords(s).join(' '))
    .filter(s => s.length >= 12);
  const uniqueSentences = new Set(normSentences);
  const duplicateSentenceRatio = normSentences.length >= 3
    ? 1 - (uniqueSentences.size / normSentences.length)
    : 0;

  let repeatedFourGramRatio = 0;
  if (totalWords >= 40) {
    const seen = new Set();
    let totalGrams = 0;
    let dupGrams = 0;
    for (let i = 0; i <= totalWords - 4; i++) {
      const g = `${words[i]} ${words[i + 1]} ${words[i + 2]} ${words[i + 3]}`;
      totalGrams++;
      if (seen.has(g)) dupGrams++;
      else seen.add(g);
    }
    repeatedFourGramRatio = totalGrams ? dupGrams / totalGrams : 0;
  }
  const isSpamRepetition = Boolean(
    totalWords >= 40 && (duplicateSentenceRatio >= 0.35 || repeatedFourGramRatio >= 0.30)
  );

  // 4. Repetitive sentence openings (mechanical style indicator)
  const firstWords = {};
  let validStarts = 0;
  sentences.forEach(s => {
    const fw = (s.toLowerCase().match(/[a-z']+/) || [])[0];
    if (fw) {
      firstWords[fw] = (firstWords[fw] || 0) + 1;
      validStarts++;
    }
  });
  const topStart = Object.entries(firstWords).sort((a, b) => b[1] - a[1])[0];
  const repetitiveStart = Boolean(validStarts >= 6 && topStart && (topStart[1] / validStarts) >= 0.42);

  return {
    gibberishTokens,
    gibberishRatio,
    functionWordRatio,
    isGibberish,
    copiedPromptWords,
    promptCopyRatio,
    isHeavyPromptCopy,
    duplicateSentenceRatio,
    repeatedFourGramRatio,
    isSpamRepetition,
    repetitiveStart,
    topStart: topStart || null,
  };
}

function detectPromptType(promptText, explicitType) {
  const hint = String(explicitType || '').toLowerCase();
  const lower = String(promptText || '').toLowerCase();
  if (hint.includes('discuss') || hint.includes('both') || /discuss both|both views/.test(lower)) return 'discussion';
  if (hint.includes('advantage') || hint.includes('outweigh') || /advantages.*disadvantages|outweigh/.test(lower)) return 'advantage';
  if (hint.includes('problem') || hint.includes('solution') || hint.includes('cause') || /causes.*solutions|problems.*solutions|measures.*taken|solve this/.test(lower)) return 'problem_solution';
  if (hint.includes('two') || hint.includes('direct') || (lower.match(/\?/g) || []).length >= 2) return 'two_part';
  if (hint.includes('opinion') || hint.includes('agree') || /agree or disagree|to what extent/.test(lower)) return 'opinion';
  return 'general';
}

function extractPromptKeywords(promptText) {
  if (!promptText) return [];
  const words = tokenizeWords(String(promptText)).filter(w => w.length >= 4 && !PROMPT_STOPWORDS.has(w));
  return [...new Set(words)].slice(0, 14);
}

function analyzePromptAlignment(lowerText, words, promptText, isTask1, promptTypeHint) {
  if (!promptText || !String(promptText).trim()) return null;

  const keywords = extractPromptKeywords(promptText);
  const semMatch = semanticKeywordMatch(keywords, lowerText, words);
  const matchedKeywords = semMatch.matchedKeywords;
  const missedKeywords = semMatch.missedKeywords;
  const exactMatches = semMatch.exactMatches;
  const paraphrasedMatches = semMatch.paraphrasedMatches;
  const coverageRatio = semMatch.coverageRatio;
  const detectedType = isTask1 ? 'task1' : detectPromptType(promptText, promptTypeHint);

  let typeFeedback = null;
  if (!isTask1) {
    if (detectedType === 'discussion') {
      const hasBothSides = /\b(on the other hand|conversely|in contrast|whereas|while|others argue|other people|supporters|opponents)\b/i.test(lowerText);
      const hasOpinion = OPINION_MARKERS.some(m => lowerText.includes(m));
      if (!hasBothSides) {
        typeFeedback = 'This is a "Discuss Both Views" prompt, yet only one viewpoint is clearly signaled. Use contrast markers (e.g., "On the other hand...", "Others contend that...") to present the opposing view.';
      } else if (!hasOpinion) {
        typeFeedback = 'You discussed differing views, but the prompt also asks for YOUR opinion — state your stance explicitly in the introduction and conclusion.';
      }
    } else if (detectedType === 'advantage') {
      const hasPros = /\b(advantage|advantages|benefit|benefits|merit|merits|positive|beneficial)\b/i.test(lowerText);
      const hasCons = /\b(disadvantage|disadvantages|drawback|drawbacks|risk|risks|negative|limitation|downside)\b/i.test(lowerText);
      if (!hasPros || !hasCons) {
        typeFeedback = !hasPros && !hasCons
          ? 'This Advantages/Disadvantages prompt requires explicitly weighing both benefits and drawbacks.'
          : !hasCons
            ? 'You covered positive points, but missed clear discussion of disadvantages/drawbacks as asked by the prompt.'
            : 'You covered drawbacks, but missed clear discussion of advantages/benefits as asked by the prompt.';
      }
    } else if (detectedType === 'problem_solution') {
      const hasCausesOrProblems = /\b(cause|causes|reason|reasons|problem|problems|issue|factor|leads to|result of|due to)\b/i.test(lowerText);
      const hasSolutions = /\b(solution|solutions|measure|measures|solve|tackle|address|policy|policies|government should|authorities should|step|steps)\b/i.test(lowerText);
      if (!hasCausesOrProblems || !hasSolutions) {
        typeFeedback = !hasSolutions
          ? 'This Problem/Solution prompt asks for solutions or measures, which are not clearly signaled — dedicate a body paragraph to concrete actions.'
          : 'This Problem/Solution prompt asks you to explain the causes/problems clearly before presenting solutions.';
      }
    }
  } else {
    // Task 1 timeframe / unit check from prompt
    const promptYears = (String(promptText).match(/\b(?:19|20)\d{2}\b/g) || []);
    const uniqueYears = [...new Set(promptYears)];
    const missedYears = uniqueYears.filter(y => !lowerText.includes(y));
    if (uniqueYears.length > 0 && missedYears.length === uniqueYears.length) {
      typeFeedback = `The Task 1 prompt specifies timeframe (${uniqueYears.join(', ')}), which was not referenced in your report.`;
    }
  }

  return {
    keywords,
    exactMatches,
    paraphrasedMatches,
    paraphraseCount: semMatch.paraphraseCount,
    paraphraseRatio: semMatch.paraphraseRatio,
    matchedKeywords,
    missedKeywords,
    coverageRatio,
    detectedType,
    typeFeedback,
  };
}

function analyzeText(text, isTask1, promptText = '', promptTypeHint = '', taskRubric = null) {
  const words = tokenizeWords(text);
  const sentences = splitSentences(text);
  const paragraphs = splitParagraphs(text);
  const lower = text.toLowerCase();

  const paragraphWordCounts = paragraphs.map(p => tokenizeWords(p).length);
  const sentenceLengths = sentences.map(s => tokenizeWords(s).length).filter(n => n > 0);
  const avgSentenceLength = sentenceLengths.length ? sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length : 0;
  const sentenceLengthStdDev = sentenceLengths.length > 1
    ? Math.sqrt(sentenceLengths.reduce((a, b) => a + Math.pow(b - avgSentenceLength, 2), 0) / sentenceLengths.length)
    : 0;

  const uniqueWords = new Set(words);
  const sampleForTtr = words.slice(0, 300);
  const ttr = sampleForTtr.length ? new Set(sampleForTtr).size / sampleForTtr.length : 0;
  const avgWordLength = words.length ? words.reduce((a, w) => a + w.length, 0) / words.length : 0;

  // Content word repetition with exact top repeated words
  const contentWordFreq = {};
  words.forEach(w => {
    if (!STOPWORDS.has(w) && w.length > 3) contentWordFreq[w] = (contentWordFreq[w] || 0) + 1;
  });
  const sortedRepeats = Object.entries(contentWordFreq).sort((a, b) => b[1] - a[1]);
  const topWordFreq = sortedRepeats[0] ? sortedRepeats[0][1] : 0;
  const topWordFreqRatio = words.length ? topWordFreq / words.length : 0;

  const minRepeatCount = isTask1 ? 4 : 4;
  const repeatedWords = sortedRepeats
    .filter(([w, cnt]) => cnt >= minRepeatCount && (cnt / Math.max(words.length, 1)) >= 0.015)
    .slice(0, 3)
    .map(([word, count]) => ({
      word,
      count,
      suggestions: WORD_UPGRADES[word] || null,
    }));

  // Linkers + missing categories
  const linkerCategoriesPresent = [];
  const missingLinkerCategories = [];
  Object.entries(LINKERS).forEach(([cat, phrases]) => {
    if (cat === 'summary') return;
    if (countPhraseOccurrences(lower, phrases).total > 0) linkerCategoriesPresent.push(cat);
    else missingLinkerCategories.push(cat);
  });

  const linkerHits = countPhraseOccurrences(lower, ALL_LINKERS);
  const informalHits = countPhraseOccurrences(lower, INFORMAL_WORDS);
  const weakPhraseHits = countPhraseOccurrences(lower, Object.keys(WEAK_PHRASE_UPGRADES));
  const opinionHits = countPhraseOccurrences(lower, OPINION_MARKERS);
  const conclusionHits = countPhraseOccurrences(lower, CONCLUSION_MARKERS);
  const overviewHits = countPhraseOccurrences(lower, OVERVIEW_MARKERS);
  const dataVocabHits = countPhraseOccurrences(lower, DATA_VOCAB);
  const comparisonHits = countPhraseOccurrences(lower, COMPARISON_VOCAB);
  const evidenceHits = countPhraseOccurrences(lower, EVIDENCE_MARKERS);

  const overuseLinker = Object.entries(linkerHits.counts).sort((a, b) => b[1] - a[1])[0];
  const linkerOveruse = Boolean(
    overuseLinker &&
    ((linkerHits.total >= 4 && (overuseLinker[1] / linkerHits.total) > 0.35) || overuseLinker[1] >= 4)
  );

  // Body paragraph development check
  const shortBodyParagraphs = [];
  if (paragraphs.length >= 3) {
    const bodyEnd = paragraphs.length >= 4 ? paragraphs.length - 1 : paragraphs.length;
    for (let i = 1; i < bodyEnd; i++) {
      if (paragraphWordCounts[i] < (isTask1 ? 35 : 45)) {
        shortBodyParagraphs.push({ index: i + 1, words: paragraphWordCounts[i] });
      }
    }
  }

  // Numerical references count (for Task 1)
  const numericHits = (text.match(/\b\d+(?:[\.,%]\d+)?\b/g) || []).length;

  // Academic words count + exact list found
  const academicWordsFound = [];
  uniqueWords.forEach(w => {
    if (ACADEMIC_WORDS.has(w)) academicWordsFound.push(w);
  });
  const academicCount = academicWordsFound.length;

  // Typo/Spelling checking
  const detectedTypos = [];
  words.forEach(w => {
    if (COMMON_TYPOS[w]) {
      detectedTypos.push(`"${w}" → "${COMMON_TYPOS[w]}"`);
    }
  });

  // Grammar range checks
  const complexHits = countPhraseOccurrences(lower, ['although', 'because', 'since', 'while', 'if', 'unless', 'whereas', 'though', 'even though', 'as long as']);
  const passiveRegex = /\b(is|are|was|were|be|been|being)\b\s+(\w+ed|done|seen|made|taken|given|shown|written|chosen|eaten|kept|lost|built|held|spent|understood|found|brought|bought|taught|caught|drawn|grown)\b/gi;
  const passiveMatches = text.match(passiveRegex) || [];
  const relativeRegex = /\b(which|who|whom|whose)\b\s+(\w+)/gi;
  const relativeMatches = text.match(relativeRegex) || [];
  const conditionalHits = (text.match(/\b(if|unless|provided that)\b/gi) || []).length;
  const modalHits = (text.match(/\b(would|could|should|might|may|must)\b/gi) || []).length;
  const gerundSubjectHits = (text.match(/^[A-Z]\w+ing\b\s+(is|was|has|provides|shows|helps|enables)/m) || []).length;

  // Specific grammar & punctuation errors
  const lowercaseIHits = (text.match(/\bi\b/g) || []).length;
  const missingCapsHits = [];
  sentences.forEach(s => {
    const firstChar = s.replace(/[^a-zA-Z]/, '')[0];
    if (firstChar && firstChar === firstChar.toLowerCase()) {
      missingCapsHits.push(s.split(/\s+/).slice(0, 4).join(' '));
    }
  });

  const doubleNegativeHits = (text.match(/\b(don't|doesn't|didn't|cannot|can't|won't)\b\s+(have|do|see|want)?\s+\b(no|nothing|nowhere|nobody)\b/gi) || []).length;

  const doubleWordHits = [];
  const doubleWordsRegex = /\b(the|a|an|and|or|but|so|in|on|at|to|of|for|with|is|are|was|were|be|been)\b\s+\1\b/gi;
  let match;
  while ((match = doubleWordsRegex.exec(lower)) !== null) {
    doubleWordHits.push(match[0]);
  }

  // Comma splices before conjunctive adverbs (", however,", ", therefore,", ", moreover,", ", furthermore,")
  const commaSpliceRegex = /[a-z0-9]\s*,\s*(however|therefore|moreover|furthermore|consequently|nevertheless)\s*,/gi;
  const commaSpliceDetails = [];
  while ((match = commaSpliceRegex.exec(text)) !== null) {
    commaSpliceDetails.push(match[1].toLowerCase());
  }

  // Overly long run-on sentences (> 38 words)
  const longRunOnSentences = sentences
    .filter(s => tokenizeWords(s).length > 38)
    .slice(0, 2)
    .map(s => ({
      words: tokenizeWords(s).length,
      preview: s.split(/\s+/).slice(0, 6).join(' ') + '...',
    }));

  // Subject-Verb Agreement obvious errors
  const agreementErrors = [];
  const heSheItErrors = /\b(he|she|it)\b\s+\b(have|do|go|want|like|seem|think|know)\b/gi;
  let sMatch;
  while ((sMatch = heSheItErrors.exec(lower)) !== null) agreementErrors.push(sMatch[0]);
  const pluralErrors = /\b(they|we|you)\b\s+\b(has|does|goes|wants|likes|seems|thinks|knows)\b/gi;
  while ((sMatch = pluralErrors.exec(lower)) !== null) agreementErrors.push(sMatch[0]);
  const peopleIsErrors = /\bpeople\b\s+\b(is|was|has)\b/gi;
  while ((sMatch = peopleIsErrors.exec(lower)) !== null) agreementErrors.push(sMatch[0]);

  const ieltsGrammarHits = [];
  IELTS_GRAMMAR_PATTERNS.forEach(({ re, label }) => {
    re.lastIndex = 0;
    const m = lower.match(re);
    if (m && m.length) {
      ieltsGrammarHits.push({ label, count: m.length, sample: m[0] });
    }
  });
  const ieltsGrammarCount = ieltsGrammarHits.reduce((acc, h) => acc + h.count, 0);

  const chatSlangHits = countPhraseOccurrences(lower, CHAT_SLANG_WORDS);
  const shoutingWords = (text.match(/\b[A-Z]{5,}\b/g) || []).filter(w => !ALLOWED_ACRONYMS.has(w));
  const missingEndPunct = Boolean(
    paragraphs.length > 0 &&
    paragraphs.filter(p => tokenizeWords(p).length >= 8 && !/[.!?]["')\]]*$/.test(p.trim())).length > 0
  );

  const integrity = analyzeIntegrity(text, words, sentences, promptText);
  const effectiveWordCount = Math.max(0, words.length - integrity.copiedPromptWords);

  const promptAlignment = analyzePromptAlignment(lower, words, promptText, isTask1, promptTypeHint);

  // Layer 1: Per-test rubric checks (Band 9 model copy, concept-aware TF-IDF cosine, Task 1 facts)
  const modelCopy = taskRubric ? detectModelCopy(text, taskRubric.h5, taskRubric.h3) : null;
  const modelSimilarity = taskRubric && taskRubric.vec
    ? computeSemanticCosineSimilarity(text, taskRubric.vec, CORPUS_IDF)
    : null;
  const factCheck = (isTask1 && taskRubric)
    ? verifyTask1Facts(text, lower, words, taskRubric)
    : null;
  const isNonNumericTask1 = Boolean(isTask1 && factCheck && (factCheck.kind === 'map' || factCheck.kind === 'process'));

  // Layer 3: Discourse, paragraph cohesion flow, PEEL roles, stance consistency & template clichés
  const discourse = analyzeDiscourse({
    paragraphs,
    lowerText: lower,
    words,
    promptText,
    isTask1,
  });

  // Layer 4: Sentence fragments, Task 1 tense alignment, mis-collocations & high-band collocations
  const deepLanguage = analyzeDeepLanguage({
    text,
    lowerText: lower,
    words,
    sentences,
    isTask1,
    rubricTask1: isTask1 ? taskRubric : null,
  });

  // Detect argumentative/opinion essay signals (valid for Task 2, wrong genre for Academic Task 1)
  const essayStyleHits = countPhraseOccurrences(lower, [
    'this essay', 'in conclusion', 'to conclude', 'governments should', 'authorities should',
    'people should', 'society should', 'we should', 'i strongly agree', 'i strongly disagree',
    'agree with', 'disagree with', 'pros and cons', 'advantages and disadvantages',
    'both sides', 'on the other hand', 'some people argue', 'some people believe', 'others argue'
  ]);
  const task1ReportHits = countPhraseOccurrences(lower, [
    'the line graph', 'the bar chart', 'the pie chart', 'the chart illustrates', 'the graph illustrates',
    'the chart shows', 'the graph shows', 'the table shows', 'the table illustrates',
    'the diagram illustrates', 'the diagram shows', 'the map shows', 'the given chart',
    'the given graph', 'the provided chart', 'the provided graph', 'as can be seen from the chart',
    'as shown in the graph', 'over the given period', 'rose sharply', 'fell sharply', 'peaked at'
  ]);

  const isWrongGenreForTask1 = Boolean(
    isTask1 &&
    words.length >= 50 &&
    (
      (opinionHits.total >= 1 && (isNonNumericTask1 ? essayStyleHits.total >= 1 : numericHits <= 1)) ||
      (essayStyleHits.total >= 2 && (isNonNumericTask1 ? (!factCheck.hasMapLanguage && !factCheck.hasProcessLanguage) : numericHits <= 1) && overviewHits.total === 0) ||
      (!isNonNumericTask1 && numericHits === 0 && overviewHits.total === 0 && Object.keys(dataVocabHits.counts).length <= 1 && (opinionHits.total > 0 || conclusionHits.total > 0 || essayStyleHits.total >= 1))
    )
  );
  const isWrongGenreForTask2 = Boolean(
    !isTask1 &&
    words.length >= 60 &&
    task1ReportHits.total >= 1 &&
    opinionHits.total === 0 &&
    essayStyleHits.total === 0 &&
    (numericHits >= 4 || Object.keys(dataVocabHits.counts).length >= 5)
  );
  const lowModelSim = Boolean(modelSimilarity && modelSimilarity.combined < 0.11);
  const strongModelSim = Boolean(modelSimilarity && modelSimilarity.combined >= 0.30);
  const isSeverelyOffTopic = Boolean(
    !integrity.isHeavyPromptCopy &&
    !(modelCopy && modelCopy.isHeavyModelCopy) &&
    !strongModelSim &&
    (
      (
        promptAlignment &&
        promptAlignment.keywords.length >= 3 &&
        (
          promptAlignment.coverageRatio === 0 ||
          (promptAlignment.coverageRatio < 0.18 && (!isTask1 || numericHits === 0 || lowModelSim))
        )
      ) ||
      (lowModelSim && promptAlignment && promptAlignment.coverageRatio < 0.25 && words.length >= 60)
    )
  );

  return {
    wordCount: words.length,
    effectiveWordCount,
    integrity,
    modelCopy,
    modelSimilarity,
    factCheck,
    isNonNumericTask1,
    discourse,
    deepLanguage,
    isWrongGenreForTask1,
    isWrongGenreForTask2,
    isSeverelyOffTopic,
    essayStyleCount: essayStyleHits.total,
    chatSlangCount: chatSlangHits.total,
    chatSlangFound: Object.keys(chatSlangHits.counts),
    shoutingCount: shoutingWords.length,
    sentenceCount: sentences.length,
    paragraphCount: paragraphs.length,
    paragraphs,
    paragraphWordCounts,
    shortBodyParagraphs,
    avgSentenceLength,
    sentenceLengthStdDev,
    ttr,
    avgWordLength,
    topWordFreqRatio,
    repeatedWords,
    linkerCategoryCount: linkerCategoriesPresent.length,
    linkerCategoriesPresent,
    missingLinkerCategories,
    linkerTotal: linkerHits.total,
    linkerOveruse,
    overuseLinker,
    informalWordCount: informalHits.total,
    informalWordsFound: Object.keys(informalHits.counts),
    weakPhrasesFound: Object.keys(weakPhraseHits.counts),
    opinionMarkerCount: opinionHits.total,
    conclusionMarkerCount: conclusionHits.total,
    overviewMarkerCount: overviewHits.total,
    dataVocabCount: Object.keys(dataVocabHits.counts).length,
    comparisonVocabCount: Object.keys(comparisonHits.counts).length,
    evidenceMarkerCount: evidenceHits.total,
    numericHits,
    academicCount,
    academicWordsFound,
    detectedTypos,
    promptAlignment,
    grammarRange: {
      complexCount: complexHits.total,
      complexWordsFound: Object.keys(complexHits.counts),
      passiveCount: passiveMatches.length,
      passiveExamples: passiveMatches.slice(0, 2),
      relativeCount: relativeMatches.length,
      conditionalCount: conditionalHits,
      modalCount: modalHits,
      gerundSubjectCount: gerundSubjectHits,
    },
    grammarErrors: {
      lowercaseI: lowercaseIHits,
      missingCaps: missingCapsHits.length,
      missingCapsDetails: missingCapsHits.slice(0, 2),
      doubleNegatives: doubleNegativeHits,
      doubleWords: doubleWordHits.length,
      doubleWordDetails: [...new Set(doubleWordHits)].slice(0, 3),
      commaSplices: commaSpliceDetails.length,
      commaSpliceDetails: [...new Set(commaSpliceDetails)].slice(0, 3),
      longRunOnSentences,
      agreement: agreementErrors.length,
      agreementDetails: [...new Set(agreementErrors)].slice(0, 3),
      ieltsGrammarCount,
      ieltsGrammarDetails: ieltsGrammarHits.slice(0, 4).map(h => h.label),
      missingEndPunct,
    },
  };
}

function scoreTaskAchievement(a, isTask1) {
  let band = 5.0;
  const notes = [];
  const minWords = isTask1 ? 150 : 250;
  const lowWords = isTask1 ? 120 : 210;
  const wc = a.effectiveWordCount;
  const integ = a.integrity;

  if (integ.isGibberish) {
    notes.push('Unintelligible or non-standard text detected — real IELTS assigns Band 1.0 when text cannot be read as coherent English prose.');
    return { band: 1.0, notes };
  }

  if (integ.isSpamRepetition) {
    band -= 3.0;
    notes.push('Excessive copy-pasted or looped repetition detected — repeating the same sentences/phrases to pad word count is heavily penalized in IELTS.');
  }

  if (integ.copiedPromptWords >= 15) {
    notes.push(`Prompt copying detected: ${integ.copiedPromptWords} words matched the prompt verbatim and were deducted from your effective word count (${wc} original words). Paraphrase the prompt instead.`);
    if (integ.isHeavyPromptCopy) band -= 2.5;
    else band -= 0.5;
  }

  const isHeavyModelCopy = Boolean(a.modelCopy && a.modelCopy.isHeavyModelCopy);
  const isPartialModelCopy = Boolean(a.modelCopy && a.modelCopy.isPartialModelCopy);
  if (isHeavyModelCopy) {
    band -= 3.5;
    notes.unshift(`Model answer copying detected: ~${a.modelCopy.copiedWords} words (${Math.round(a.modelCopy.copiedRatio * 100)}%) match the Band 9 sample answer verbatim. Write your own original response to receive a valid band score.`);
  } else if (isPartialModelCopy) {
    band -= 1.25;
    notes.push(`Memorized/copied sample phrases detected: ~${a.modelCopy.copiedWords} words closely mirror the reference model answer — express these ideas in your own words.`);
  }

  const isWrongGenre = a.isWrongGenreForTask1 || a.isWrongGenreForTask2;
  const penalizeRelevance = isWrongGenre || a.isSeverelyOffTopic || integ.isSpamRepetition || integ.isHeavyPromptCopy || isHeavyModelCopy;

  if (wc >= minWords + 35) {
    if (!penalizeRelevance) band += 1.0;
  } else if (wc >= minWords) {
    if (!penalizeRelevance) band += 0.5;
  } else if (wc >= lowWords) {
    band -= 0.75;
    const shortBy = minWords - wc;
    notes.push(`Under length: ${wc} original word${wc === 1 ? '' : 's'} (${shortBy} short of the ${minWords}-word minimum).`);
  } else if (wc < (isTask1 ? 50 : 80)) {
    band -= 3.0;
    notes.push(`Extremely short response (${wc} original words vs. ${minWords}-word minimum) — far too brief to score above Band 2.5.`);
  } else {
    band -= 1.75;
    notes.push(`Severely under length: at ${wc} original words (minimum ${minWords}), development is too limited for Band 5.5+ in ${isTask1 ? 'Task Achievement' : 'Task Response'}.`);
  }

  if (isTask1) {
    if (a.isWrongGenreForTask1) {
      band -= 2.5;
      notes.unshift('Wrong format for Task 1: your response reads like an opinion/argumentative essay (Task 2 style) instead of an objective Academic Task 1 data report. Avoid personal opinions ("I believe", "In conclusion", "should") and report actual data/trends from the visual.');
    }

    if (a.overviewMarkerCount > 0) band += 0.75;
    else {
      band -= 1.0;
      notes.push('No clear overview statement detected — an Academic Task 1 report without a clear overview cannot normally exceed Band 5.0–5.5 in Task Achievement.');
    }

    if (a.isNonNumericTask1 && a.factCheck) {
      if (a.factCheck.kind === 'map') {
        if (a.factCheck.hasMapLanguage) band += 0.75;
        else {
          band -= 0.75;
          notes.push('Limited spatial/change language for this map task — describe locations and transformations using terms like "to the north", "replaced by", "converted into", or "expanded".');
        }
      } else if (a.factCheck.kind === 'process') {
        if (a.factCheck.hasProcessLanguage && a.grammarRange.passiveCount >= 2) band += 0.75;
        else if (a.factCheck.hasProcessLanguage) band += 0.25;
        else {
          band -= 0.75;
          notes.push('Limited stage-sequencing language for this process diagram — link stages clearly with "initially", "subsequently", "following this", and passive verbs.');
        }
      }
    } else {
      if (a.numericHits >= 5) band += 0.75;
      else if (a.numericHits >= 3) band += 0.5;
      else if (a.numericHits === 0) {
        band -= 1.5;
        notes.push('No specific figures, percentages, or numbers were cited — back up your main trends with exact data from the prompt.');
      } else {
        band -= 0.5;
        notes.push(`Only ${a.numericHits} numerical reference${a.numericHits === 1 ? '' : 's'} detected — include at least 4–6 key figures to support comparisons.`);
      }
    }

    if (a.comparisonVocabCount >= 3) band += 0.5;
    else if (a.comparisonVocabCount === 0 && wc >= 80 && !a.isNonNumericTask1) {
      band -= 0.5;
      notes.push('Missing comparison language — use terms like "compared to", "whereas", "higher than", or "respectively" to contrast categories.');
    }

    if (a.dataVocabCount >= 5 && !a.isNonNumericTask1) band += 0.25;

    // Layer 1: Per-test Task 1 fact, entity, year, numeric range & trend verification
    if (a.factCheck && !isHeavyModelCopy && !a.isWrongGenreForTask1) {
      const fc = a.factCheck;
      if (fc.entitiesTotal >= 3) {
        if (fc.entityCoverage === 0) {
          band -= 1.5;
          notes.push(`Key chart categories/entities missing — your report did not mention any of the main subjects (${fc.missedEntities.slice(0, 4).join(', ')}).`);
        } else if (fc.entityCoverage < 0.5) {
          band -= 0.75;
          notes.push(`Incomplete entity coverage — you missed key subjects shown in the visual (${fc.missedEntities.slice(0, 4).join(', ')}).`);
        } else if (fc.missedEntities.length === 1 && fc.entitiesTotal <= 5) {
          band -= 0.25;
          notes.push(`Omitted key category: "${fc.missedEntities[0]}" was not mentioned in your report.`);
        } else if (fc.entityCoverage === 1 && !penalizeRelevance) {
          band += 0.25;
        }
      }
      if (fc.kind === 'data' && fc.outOfRangeNumbers.length >= 2) {
        band -= 1.25;
        notes.push(`Potentially inaccurate/out-of-range figures detected (${fc.outOfRangeNumbers.slice(0, 4).join(', ')}) — double-check your numbers against the actual chart scale.`);
      } else if (fc.kind === 'data' && fc.outOfRangeNumbers.length === 1) {
        band -= 0.5;
        notes.push(`Check the figure "${fc.outOfRangeNumbers[0]}" — it appears outside the expected range shown in this visual.`);
      }
      if (fc.unexpectedYears.length >= 1) {
        band -= 0.5;
        notes.push(`Off-chart year${fc.unexpectedYears.length > 1 ? 's' : ''} cited (${fc.unexpectedYears.join(', ')}) — stick to the timeframe given in the task (${fc.expectedYears.slice(0, 5).join(', ')}).`);
      }
      if (fc.kind === 'data' && fc.expectedTrends.length >= 2 && fc.matchedTrends.length === 0 && wc >= 100) {
        band -= 0.5;
        notes.push('Key trend direction language is missing — clearly describe whether figures rose, fell, remained stable, or fluctuated.');
      }
    }
  } else {
    if (a.isWrongGenreForTask2) {
      band -= 2.5;
      notes.unshift('Wrong format for Task 2: your response reads like a Task 1 chart/graph data report rather than an argumentative/discursive essay. Present a clear thesis, reasoned arguments, and examples.');
    }

    if (a.opinionMarkerCount > 0) band += 0.5;
    else {
      band -= 0.75;
      notes.push('Your position is not explicitly stated — add a clear thesis in the introduction (e.g., "I strongly agree that..." or "This essay will argue that...").');
    }

    if (a.paragraphCount >= 4 && a.paragraphCount <= 6) band += 0.5;
    else if (a.paragraphCount < 3) {
      band -= 1.0;
      notes.push(`Only ${a.paragraphCount} paragraph${a.paragraphCount === 1 ? '' : 's'} detected — divide your essay into 4–5 clear paragraphs (Introduction, Body 1, Body 2, Conclusion).`);
    }

    if (a.conclusionMarkerCount > 0) band += 0.5;
    else {
      band -= 0.5;
      notes.push('No clear conclusion signal detected — finish with a dedicated closing paragraph starting with "In conclusion," or "To summarize," that restates your position.');
    }

    if (a.evidenceMarkerCount >= 2) band += 0.5;
    else if (a.evidenceMarkerCount === 0 && wc >= 140) {
      band -= 0.5;
      notes.push('No explicit supporting examples detected — illustrate each body point using "for example", "for instance", or "such as".');
    }
  }

  if (a.shortBodyParagraphs.length > 0) {
    band -= 0.25;
    const first = a.shortBodyParagraphs[0];
    notes.push(`Paragraph ${first.index} is underdeveloped (${first.words} words) — expand it with an explanation and a concrete example.`);
  }

  if (a.promptAlignment) {
    const pa = a.promptAlignment;
    if (pa.keywords.length >= 3) {
      if (pa.coverageRatio >= 0.55 && !penalizeRelevance) band += 0.5;
      else if (pa.coverageRatio >= 0.35 && !penalizeRelevance) band += 0.25;
      else if (pa.coverageRatio === 0) {
        band -= 2.5;
        notes.unshift(`Off-topic response — none of the key prompt concepts (${pa.missedKeywords.slice(0, 5).join(', ')}) were addressed. Band score is strictly capped.`);
      } else if (pa.coverageRatio < 0.2) {
        band -= 1.5;
        notes.push(`Low overlap with the prompt topic — key prompt concepts (${pa.missedKeywords.slice(0, 4).join(', ')}) were not clearly addressed.`);
      } else if (pa.missedKeywords.length >= 2) {
        band -= 0.25;
        notes.push(`Prompt concepts like "${pa.missedKeywords.slice(0, 3).join('", "')}" were barely mentioned — make sure every part of the question is directly answered.`);
      }
    }
    if (pa.typeFeedback) {
      band -= 0.5;
      notes.push(pa.typeFeedback);
    }
  }

  // Layer 1: Concept-aware TF-IDF cosine similarity against this test's Band 9 reference
  if (a.modelSimilarity && !isHeavyModelCopy && !isPartialModelCopy) {
    const sim = a.modelSimilarity.combined;
    if (sim >= 0.38 && !penalizeRelevance) band += 0.5;
    else if (sim >= 0.26 && !penalizeRelevance) band += 0.25;
    else if (sim < 0.12 && wc >= 60 && !a.isWrongGenreForTask1 && !a.isWrongGenreForTask2) {
      band -= 1.0;
      notes.push('Low semantic relevance to this specific test prompt — your content drifts away from the core topic and expected features.');
    }
  }

  // Layer 3: Argument structure, stance consistency, multi-part prompt & overview data-dump checks
  if (a.discourse && !isHeavyModelCopy && !isWrongGenre) {
    const d = a.discourse;
    if (!isTask1 && d.stance && d.stance.hasStanceContradiction) {
      band -= 1.0;
      notes.push(`Contradictory position detected: your introduction expresses a "${d.stance.introStance}" stance while your conclusion shifts to "${d.stance.conclusionStance}". Keep your overall opinion consistent throughout.`);
    }
    if (!isTask1 && d.multiPart && d.multiPart.missedParts.length > 0) {
      band -= 0.75;
      notes.push(`Incomplete response to multi-part prompt: you did not clearly address ${d.multiPart.missedParts[0]}. Cover every question asked in the prompt for Band 6.5+.`);
    }
    if (!isTask1 && d.roles) {
      if (d.roles.peelCompleteBodies >= 2 && !penalizeRelevance) band += 0.25;
      else if (d.roles.unexplainedBodies.length >= 2) {
        band -= 0.25;
        notes.push(`Body paragraphs (${d.roles.unexplainedBodies.join(', ')}) state claims without explicit causal reasoning — explain *why* each point matters using "because", "as a result", or "which leads to".`);
      }
      if (d.roles.conclusionHasNewExamples) {
        band -= 0.25;
        notes.push('Avoid introducing brand-new examples or statistics inside your conclusion — summarize your main points and restate your position instead.');
      }
    }
    if (isTask1 && d.roles && d.roles.overviewDataDump) {
      band -= 0.5;
      notes.push('Your Task 1 overview contains too many granular figures — keep the overview focused on high-level trends/comparisons and move exact numbers into body paragraphs.');
    }
  }

  let finalBand = clampBand(Math.min(band, 8.5));
  if (isHeavyModelCopy) finalBand = Math.min(finalBand, 1.5);
  else if (isPartialModelCopy) finalBand = Math.min(finalBand, 4.5);
  if (integ.isSpamRepetition) finalBand = Math.min(finalBand, 2.0);
  if (integ.isHeavyPromptCopy) finalBand = Math.min(finalBand, 2.5);
  if (isWrongGenre) {
    finalBand = Math.min(finalBand, a.isSeverelyOffTopic ? 2.0 : 3.0);
  } else if (a.isSeverelyOffTopic) {
    finalBand = Math.min(finalBand, a.promptAlignment && a.promptAlignment.coverageRatio === 0 ? 2.0 : 3.0);
  } else if (isTask1 && !a.isNonNumericTask1 && a.numericHits === 0 && a.overviewMarkerCount === 0 && a.dataVocabCount <= 1) {
    finalBand = Math.min(finalBand, 3.0);
  } else if (isTask1 && a.factCheck && a.factCheck.kind === 'data' && a.factCheck.outOfRangeNumbers.length >= 2) {
    finalBand = Math.min(finalBand, 5.0);
  } else if (!isTask1 && a.discourse && a.discourse.multiPart && a.discourse.multiPart.missedParts.length > 0) {
    finalBand = Math.min(finalBand, 6.0);
  } else if (isTask1 && a.overviewMarkerCount === 0) {
    // Official IELTS descriptor: no clear overview caps TA at 5.5
    finalBand = Math.min(finalBand, 5.5);
  }

  return { band: finalBand, notes };
}

function scoreCoherenceCohesion(a, isTask1) {
  if (a.integrity.isGibberish) return { band: 1.0, notes: ['Text lacks recognizable English cohesion.'] };
  let band = 5.0;
  const notes = [];
  const minParagraphs = isTask1 ? 3 : 4;

  if (a.paragraphCount >= minParagraphs && a.paragraphCount <= 6) band += 1.0;
  else if (a.paragraphCount > 6) {
    band += 0.25;
    notes.push(`Too many fragmented paragraphs (${a.paragraphCount}) — merge closely related ideas into ${minParagraphs}–5 cohesive paragraphs.`);
  } else {
    band -= 0.75;
    notes.push(`Paragraphing needs improvement (${a.paragraphCount} detected, ${minParagraphs}+ required) — separate each main idea into its own paragraph.`);
  }

  if (a.paragraphWordCounts.length >= 4) {
    const bodyCounts = a.paragraphWordCounts.slice(1, -1);
    const maxB = Math.max(...bodyCounts);
    const minB = Math.min(...bodyCounts);
    if (maxB >= minB * 2.2 && minB < 50 && a.wordCount >= 180) {
      band -= 0.5;
      notes.push(`Uneven body paragraph balance (${a.paragraphWordCounts.join(' / ')} words) — aim for balanced body paragraphs of ~80–110 words each.`);
    } else if (minB >= (isTask1 ? 40 : 60)) {
      band += 0.5;
    }
  } else if (a.paragraphWordCounts.length === 3) {
    const maxP = Math.max(...a.paragraphWordCounts);
    const minP = Math.min(...a.paragraphWordCounts);
    if (maxP > minP * 3 && minP < 35 && a.wordCount >= 180) {
      band -= 0.5;
      notes.push(`Uneven paragraph balance (${a.paragraphWordCounts.join(' / ')} words) — aim for balanced body paragraphs.`);
    }
  }

  if (a.linkerCategoryCount >= 4 && a.linkerTotal >= 5 && !a.linkerOveruse) band += 1.25;
  else if (a.linkerCategoryCount >= 3 && a.linkerTotal >= 4) band += 0.75;
  else if (a.linkerCategoryCount >= 2 && a.linkerTotal >= 3) band += 0.25;
  else if (a.linkerTotal < 2) {
    band -= 1.0;
    notes.push(`Only ${a.linkerTotal} linking phrase${a.linkerTotal === 1 ? '' : 's'} detected — connect ideas smoothly using contrast ("however"), addition ("moreover"), and result ("consequently") markers.`);
  } else if (a.missingLinkerCategories.length >= 3) {
    const catNames = { addition: 'addition ("furthermore")', contrast: 'contrast ("however")', cause_effect: 'cause/effect ("consequently")', example: 'examples ("for instance")' };
    const missing = a.missingLinkerCategories.slice(0, 2).map(c => catNames[c]).filter(Boolean);
    if (missing.length) {
      notes.push(`Limited variety of transitions — try adding ${missing.join(' and ')} links between sentences.`);
    }
  }

  if (a.linkerOveruse && a.overuseLinker) {
    band -= 0.75;
    const [word, count] = a.overuseLinker;
    const alts = LINKER_ALTERNATIVES[word] || 'varied synonyms like "nevertheless", "moreover", or "consequently"';
    notes.push(`Mechanical linker overuse: "${word}" appears ${count} times (${Math.round((count / Math.max(a.linkerTotal, 1)) * 100)}% of your transitions) — swap some instances for ${alts}.`);
  }

  if (a.integrity.repetitiveStart && a.integrity.topStart) {
    band -= 0.5;
    notes.push(`Repetitive sentence openings: "${a.integrity.topStart[0]}" starts ${a.integrity.topStart[1]} sentences — vary how you open sentences for smoother flow.`);
  }

  // Layer 3: Adjacent sentence-to-sentence lexical/concept cohesion & referencing flow
  if (a.discourse && !a.integrity.isSpamRepetition) {
    if (a.discourse.isDisjointed) {
      band -= 1.0;
      notes.push(`Disconnected sentence flow (${Math.round(a.discourse.cohesionRatio * 100)}% adjacent cohesion) — several consecutive sentences jump topics without clear referencing ("this trend", "such measures") or logical links.`);
    } else if (a.discourse.lowCohesionParagraphs.length > 0) {
      band -= 0.5;
      const p = a.discourse.lowCohesionParagraphs[0];
      notes.push(`Paragraph ${p.index} feels loosely connected (${Math.round(p.ratio * 100)}% sentence continuity) — tie sentences together using pronouns, synonyms, and cohesive referencing.`);
    } else if (a.discourse.cohesionRatio >= 0.78 && a.discourse.totalPairs >= 5) {
      band += 0.25;
    }
  }

  if (a.integrity.isSpamRepetition) band = Math.min(band, 2.5);
  return { band: clampBand(Math.min(band, 8.5)), notes };
}

function scoreLexicalResource(a, isTask1) {
  if (a.integrity.isGibberish) return { band: 1.0, notes: ['Unintelligible vocabulary — unable to assess English lexical resource.'] };
  let band = 5.0;
  const notes = [];
  const enoughLengthForTtr = a.effectiveWordCount >= (isTask1 ? 110 : 170);

  if (enoughLengthForTtr && a.ttr >= 0.58) band += 1.0;
  else if (enoughLengthForTtr && a.ttr >= 0.48) band += 0.5;
  else if (a.ttr < 0.34) {
    band -= 1.0;
    notes.push(`Vocabulary variety is low (${Math.round(a.ttr * 100)}% unique words) — paraphrase key nouns and verbs instead of repeating them.`);
  } else if (a.ttr < 0.42) {
    band -= 0.25;
  }

  if (a.repeatedWords.length > 0) {
    band -= Math.min(1.0, a.repeatedWords.length * 0.4);
    const firstRep = a.repeatedWords[0];
    const swapTip = firstRep.suggestions
      ? ` — try alternatives like ${firstRep.suggestions.slice(0, 3).map(s => `"${s}"`).join(', ')}`
      : ' — replace repeated occurrences with synonyms or pronouns';
    notes.push(`Word repetition: you used "${firstRep.word}" ${firstRep.count} times${swapTip}.`);
  }

  const academicDensity = a.wordCount ? (a.academicCount / a.wordCount) * 100 : 0;
  if (enoughLengthForTtr && academicDensity >= 7.5) band += 1.25;
  else if (enoughLengthForTtr && academicDensity >= 4.5) band += 0.75;
  else if (academicDensity >= 2.5) band += 0.25;
  else {
    band -= 0.5;
    notes.push(`Only ${a.academicCount} academic vocabulary word${a.academicCount === 1 ? '' : 's'} detected (${academicDensity.toFixed(1)}% density) — upgrade everyday words into precise academic collocations.`);
  }

  if (enoughLengthForTtr && a.avgWordLength >= 5.1) band += 0.5;
  else if (enoughLengthForTtr && a.avgWordLength >= 4.6) band += 0.25;
  else if (a.avgWordLength < 4.1) {
    band -= 0.5;
    notes.push(`Average word length is short (${a.avgWordLength.toFixed(1)} letters) — replace basic words with more precise academic terminology.`);
  }

  if (a.informalWordCount === 0 && a.chatSlangCount === 0) {
    if (enoughLengthForTtr) band += 0.25;
  } else {
    if (a.informalWordCount > 0) {
      const sampleInformal = a.informalWordsFound.slice(0, 3).map(w => `"${w}" → "${INFORMAL_REPLACEMENTS[w] || 'formal equivalent'}"`);
      band -= a.informalWordCount <= 2 ? 0.5 : 1.0;
      notes.push(`Informal phrasing/contractions (${sampleInformal.join(', ')}) — academic IELTS requires a formal, objective register.`);
    }
    if (a.chatSlangCount > 0) {
      band -= Math.min(1.5, a.chatSlangCount * 0.5);
      notes.push(`Casual/text-speak slang detected (${a.chatSlangFound.slice(0, 4).map(w => `"${w}"`).join(', ')}) — strictly avoid chat abbreviations in IELTS.`);
    }
  }

  if (a.shoutingCount >= 2) {
    band -= 0.5;
    notes.push('Avoid writing words in ALL CAPS — use standard capitalization for emphasis.');
  }

  if (a.weakPhrasesFound.length > 0) {
    band -= Math.min(0.75, a.weakPhrasesFound.length * 0.25);
    const sampleWeak = a.weakPhrasesFound.slice(0, 2).map(p => `"${p}" → "${WEAK_PHRASE_UPGRADES[p]}"`);
    notes.push(`Overused / low-band phrase${a.weakPhrasesFound.length > 1 ? 's' : ''} spotted: ${sampleWeak.join('; ')}.`);
  }

  const typoRate = a.wordCount ? (a.detectedTypos.length / a.wordCount) * 100 : 0;
  if (typoRate > 0) {
    let penalty = 0.25;
    if (typoRate > 3.5) penalty = 1.75;
    else if (typoRate > 1.8) penalty = 1.25;
    else if (typoRate > 0.6) penalty = 0.75;
    band -= penalty;
    const uniqueTypos = [...new Set(a.detectedTypos)];
    notes.push(`Spelling fix${uniqueTypos.length > 1 ? 'es' : ''}: ${uniqueTypos.slice(0, 5).join(', ')}.`);
  } else if (enoughLengthForTtr) {
    band += 0.25;
  }

  // Layer 2: Reward genuine paraphrasing of prompt concepts via synonyms
  if (
    a.promptAlignment &&
    a.promptAlignment.paraphraseCount >= 2 &&
    enoughLengthForTtr &&
    !a.integrity.isHeavyPromptCopy &&
    !(a.modelCopy && a.modelCopy.isHeavyModelCopy)
  ) {
    band += 0.25;
  }

  // Layer 3: Memorized IELTS template cliché check
  if (a.discourse && a.discourse.clicheCount >= 2) {
    band -= a.discourse.clicheCount >= 4 ? 0.75 : 0.5;
    notes.push(`Memorized essay cliché${a.discourse.clicheCount > 1 ? 's' : ''} detected (${a.discourse.cliches.slice(0, 3).map(c => `"${c}"`).join(', ')}) — examiners discount overused formulaic templates.`);
  }

  // Layer 4: Collocation precision, high-band academic collocations & vague-word density
  if (a.deepLanguage) {
    const dl = a.deepLanguage;
    if (dl.miscollocationCount > 0) {
      const colPenalty = dl.miscollocationCount >= 4 ? 1.0 : dl.miscollocationCount >= 2 ? 0.5 : 0.25;
      band -= colPenalty;
      const sampleFixes = dl.miscollocations.slice(0, 3).map(m => m.label).join('; ');
      notes.push(`Collocation / usage fix${dl.miscollocations.length > 1 ? 'es' : ''}: ${sampleFixes}.`);
    }
    if (enoughLengthForTtr && !(a.modelCopy && a.modelCopy.isHeavyModelCopy)) {
      if (dl.highBandCollocationCount >= 6) band += 0.5;
      else if (dl.highBandCollocationCount >= 3) band += 0.25;
    }
    if (dl.vagueDensity >= 3.0 && dl.vagueCount >= 5) {
      band -= 0.25;
      notes.push(`High density of vague words (${dl.vagueCount}× e.g. "thing", "good", "bad", "big", "very") — swap them for precise academic terms.`);
    }
  }

  if (a.integrity.isSpamRepetition) band = Math.min(band, 2.5);
  return { band: clampBand(Math.min(band, 8.5)), notes };
}

function scoreGrammar(a) {
  if (a.integrity.isGibberish) return { band: 1.0, notes: ['Unable to identify valid English sentence structures.'] };
  let band = 5.0;
  const notes = [];

  if (a.sentenceCount < 3) {
    band -= 1.5;
    notes.push(`Only ${a.sentenceCount} complete sentence${a.sentenceCount === 1 ? '' : 's'} detected — write full, properly punctuated sentences.`);
  }

  if (a.avgSentenceLength >= 14 && a.avgSentenceLength <= 25) band += 0.5;
  else if (a.avgSentenceLength >= 11 && a.avgSentenceLength <= 28) band += 0.25;
  else if (a.avgSentenceLength < 9) {
    band -= 0.75;
    notes.push(`Sentences average only ${a.avgSentenceLength.toFixed(1)} words — combine choppy sentences using relative clauses ("which", "who") or subordinators ("although", "because").`);
  } else if (a.avgSentenceLength > 30) {
    band -= 0.5;
    notes.push(`Sentences average ${a.avgSentenceLength.toFixed(1)} words — break long multi-clause chains into crisp 15–25 word sentences to avoid losing accuracy.`);
  }

  if (a.sentenceLengthStdDev >= 5.0 && a.sentenceCount >= 6) band += 0.5;
  else if (a.sentenceLengthStdDev >= 3.5 && a.sentenceCount >= 5) band += 0.25;

  const missingStructures = [];
  let rangeScore = 0;
  if (a.grammarRange.complexCount >= 2) rangeScore++; else missingStructures.push('subordinating clauses ("although", "whereas", "because")');
  if (a.grammarRange.passiveCount > 0) rangeScore++; else missingStructures.push('passive voice ("is considered", "can be reduced")');
  if (a.grammarRange.relativeCount > 0) rangeScore++; else missingStructures.push('relative clauses ("which...", "who...")');
  if (a.grammarRange.conditionalCount > 0) rangeScore++; else missingStructures.push('conditionals ("if...", "unless...")');
  if (a.grammarRange.modalCount > 0) rangeScore++;

  if (rangeScore === 5) band += 1.25;
  else if (rangeScore === 4) band += 0.75;
  else if (rangeScore === 3) band += 0.5;
  else if (rangeScore === 2) band += 0.0;
  else {
    band -= 0.75;
    notes.push(`Limited grammatical range (${rangeScore}/5 structure types used) — weave in ${missingStructures.slice(0, 2).join(' and ')}.`);
  }

  if (a.grammarErrors.longRunOnSentences.length > 0) {
    band -= Math.min(0.75, a.grammarErrors.longRunOnSentences.length * 0.35);
    const runOn = a.grammarErrors.longRunOnSentences[0];
    notes.push(`Very long run-on sentence (${runOn.words} words starting with "${runOn.preview}") — split into two clear sentences to maintain control.`);
  }

  if (a.grammarErrors.commaSplices > 0) {
    const word = a.grammarErrors.commaSpliceDetails[0];
    notes.push(`Punctuation check: found ", ${word}," joining clauses — use a semicolon or new sentence (e.g., "...; ${word}, ...").`);
  }

  if (a.grammarErrors.missingEndPunct) {
    band -= 0.25;
    notes.push('Missing terminal punctuation (period/full stop) at the end of a paragraph.');
  }

  const specificErrorNotes = [];
  if (a.grammarErrors.ieltsGrammarDetails.length > 0) {
    specificErrorNotes.push(...a.grammarErrors.ieltsGrammarDetails);
  }
  if (a.grammarErrors.agreementDetails.length > 0) {
    specificErrorNotes.push(`subject-verb agreement (${a.grammarErrors.agreementDetails.map(x => `"${x}"`).join(', ')})`);
  }
  if (a.grammarErrors.doubleWordDetails.length > 0) {
    specificErrorNotes.push(`repeated words (${a.grammarErrors.doubleWordDetails.map(x => `"${x}"`).join(', ')})`);
  }
  if (a.grammarErrors.lowercaseI > 0) {
    specificErrorNotes.push(`lowercase "i" (${a.grammarErrors.lowercaseI}× — always capitalize "I")`);
  }
  if (a.grammarErrors.missingCaps > 0) {
    specificErrorNotes.push(`uncapitalized sentence start (${a.grammarErrors.missingCapsDetails.map(x => `"${x}..."`).join(', ')})`);
  }

  let errorCount = 0;
  errorCount += a.grammarErrors.lowercaseI;
  errorCount += a.grammarErrors.missingCaps;
  errorCount += a.grammarErrors.doubleNegatives;
  errorCount += a.grammarErrors.doubleWords;
  errorCount += a.grammarErrors.agreement;
  errorCount += a.grammarErrors.commaSplices;
  errorCount += a.grammarErrors.ieltsGrammarCount;
  if (a.deepLanguage && a.deepLanguage.fragmentCount > 0) {
    errorCount += a.deepLanguage.fragmentCount;
    specificErrorNotes.push(`possible sentence fragment ("${a.deepLanguage.fragments[0].slice(0, 48)}${a.deepLanguage.fragments[0].length > 48 ? '...' : ''}")`);
  }
  if (a.grammarErrors.missingEndPunct) errorCount += 1;

  const errorRate = a.wordCount ? (errorCount / a.wordCount) * 100 : 0;
  if (errorRate > 0) {
    let penalty = 0.25;
    if (errorRate > 3.5) penalty = 1.75;
    else if (errorRate > 1.8) penalty = 1.25;
    else if (errorRate > 0.7) penalty = 0.75;
    band -= penalty;
    notes.push(
      specificErrorNotes.length
        ? `Grammar & mechanics issues spotted: ${specificErrorNotes.slice(0, 4).join('; ')}.`
        : 'Grammar errors detected — proofread carefully for frequent error-free sentences (required for Band 7+).'
    );
    // Strict IELTS accuracy caps: frequent errors prevent Band 7+
    if (errorRate >= 3.0) band = Math.min(band, 5.5);
    else if (errorRate >= 1.5) band = Math.min(band, 6.5);
  } else if (a.sentenceCount >= 6 && a.effectiveWordCount >= 110) {
    band += 0.5;
  }

  // Layer 4: Task 1 timeframe tense alignment (past simple vs future projection)
  if (a.deepLanguage && a.deepLanguage.tenseCheck) {
    if (a.deepLanguage.tenseCheck.issue) {
      band -= 0.5;
      notes.push(a.deepLanguage.tenseCheck.issue);
    } else if (a.deepLanguage.tenseCheck.accurateDualTense) {
      band += 0.25;
    }
  }

  if (a.integrity.isSpamRepetition) band = Math.min(band, 2.5);
  return { band: clampBand(Math.min(band, 8.5)), notes };
}

function buildStrengths(a, isTask1, criteria) {
  const strengths = [];
  if (criteria && criteria.taskAchievement <= 3.0) {
    strengths.push('Rewrite this response to directly match the required IELTS task format and prompt before evaluating style or vocabulary strengths.');
    return strengths;
  }
  const minWords = isTask1 ? 150 : 250;

  if (a.wordCount >= minWords) {
    strengths.push(`Length target met: ${a.wordCount} words across ${a.paragraphCount} paragraph${a.paragraphCount === 1 ? '' : 's'} (${a.paragraphWordCounts.join(' / ')} words).`);
  }
  if (a.academicWordsFound.length >= 3) {
    strengths.push(`Academic vocabulary spotted: ${a.academicWordsFound.slice(0, 5).map(w => `"${w}"`).join(', ')}.`);
  }
  if (a.deepLanguage && a.deepLanguage.highBandCollocationCount >= 3) {
    strengths.push(`Natural academic collocations: ${a.deepLanguage.highBandCollocations.slice(0, 4).map(c => `"${c}"`).join(', ')}.`);
  }
  if (!isTask1 && a.discourse && a.discourse.roles && a.discourse.roles.peelCompleteBodies >= 2) {
    strengths.push(`Well-developed body paragraphs: ${a.discourse.roles.peelCompleteBodies} paragraphs combine clear reasoning with supporting examples.`);
  }
  if (isTask1 && a.deepLanguage && a.deepLanguage.tenseCheck && a.deepLanguage.tenseCheck.accurateDualTense) {
    strengths.push('Accurate tense control: shifted appropriately between past data and future projection forms.');
  }
  const grammarUsed = [];
  if (a.grammarRange.complexCount > 0) grammarUsed.push(`complex subordinators (${a.grammarRange.complexWordsFound.slice(0, 3).join(', ')})`);
  if (a.grammarRange.passiveCount > 0) grammarUsed.push(`passive voice (${a.grammarRange.passiveCount}×)`);
  if (a.grammarRange.relativeCount > 0) grammarUsed.push(`relative clauses (${a.grammarRange.relativeCount}×)`);
  if (a.grammarRange.conditionalCount > 0) grammarUsed.push(`conditionals (${a.grammarRange.conditionalCount}×)`);
  if (grammarUsed.length >= 2) {
    strengths.push(`Sentence variety: good use of ${grammarUsed.join(', ')}.`);
  }
  if (a.detectedTypos.length === 0 && a.grammarErrors.agreement === 0 && a.grammarErrors.doubleWords === 0 && a.wordCount >= 80) {
    strengths.push('Clean mechanics: zero obvious typos, repeated words, or basic subject-verb slips detected.');
  }
  if (isTask1 && a.overviewMarkerCount > 0 && (a.numericHits >= 3 || a.isNonNumericTask1)) {
    strengths.push(
      a.isNonNumericTask1
        ? `Clear Task 1 ${a.factCheck.kind} description: overview statement present.`
        : `Clear Task 1 data handling: overview present with ${a.numericHits} specific data points cited.`
    );
  }
  if (isTask1 && a.factCheck && a.factCheck.kind === 'data' && a.factCheck.entitiesTotal >= 3 && a.factCheck.entityCoverage === 1 && a.factCheck.outOfRangeNumbers.length === 0) {
    strengths.push(`Complete subject coverage: addressed all key categories (${a.factCheck.matchedEntities.slice(0, 5).join(', ')}) with in-range data.`);
  }
  if (a.promptAlignment && a.promptAlignment.paraphrasedMatches && a.promptAlignment.paraphrasedMatches.length >= 2) {
    const samplePara = a.promptAlignment.paraphrasedMatches
      .slice(0, 3)
      .map(p => `"${p.keyword}" → "${p.matchedVia}"`)
      .join(', ');
    strengths.push(`Effective paraphrasing: reframed prompt concepts using synonyms (${samplePara}).`);
  }
  if (!isTask1 && a.promptAlignment && a.promptAlignment.matchedKeywords.length >= 3) {
    strengths.push(`On-topic coverage: directly addressed key prompt themes (${a.promptAlignment.matchedKeywords.slice(0, 4).join(', ')}).`);
  }
  if (strengths.length === 0 && criteria) {
    strengths.push(`Completed ${a.wordCount} words with ${a.sentenceCount} sentences — build on this draft using the specific targeted edits below.`);
  }
  return strengths;
}

function buildSuggestions(a, isTask1, criteria, notesObj, overallTaskBand) {
  const suggestions = [];
  const allNotes = [
    ...notesObj.taskAchievement,
    ...notesObj.coherenceCohesion,
    ...notesObj.lexicalResource,
    ...notesObj.grammaticalRange,
  ];

  // Prioritize the specific quoted notes from the essay itself
  allNotes.forEach(n => {
    if (!suggestions.includes(n)) suggestions.push(n);
  });

  // Add a band-calibrated coaching target when notes are sparse (higher-band essays)
  if (suggestions.length < 3) {
    const entries = [
      ['Task Response', criteria.taskAchievement],
      ['Coherence & Cohesion', criteria.coherenceCohesion],
      ['Lexical Resource', criteria.lexicalResource],
      ['Grammatical Range', criteria.grammaticalRange],
    ].sort((x, y) => x[1] - y[1]);
    const [weakestName, weakestBand] = entries[0];

    if (overallTaskBand >= 7.5) {
      suggestions.push(`To push past Band ${overallTaskBand.toFixed(1)} toward Band 8.5+, focus on ${weakestName} (currently ${weakestBand.toFixed(1)}): refine subtle idiomatic collocations and vary sentence openings so no two consecutive sentences start the same way.`);
    } else if (weakestName === 'Lexical Resource') {
      suggestions.push(`To lift Lexical Resource from ${weakestBand.toFixed(1)} to ${(weakestBand + 0.5).toFixed(1)}, replace common verbs/nouns with topic-specific collocations (academic density is currently ${(a.wordCount ? (a.academicCount / a.wordCount) * 100 : 0).toFixed(1)}%).`);
    } else if (weakestName === 'Grammatical Range') {
      suggestions.push(`To lift Grammatical Range from ${weakestBand.toFixed(1)} to ${(weakestBand + 0.5).toFixed(1)}, combine short ideas with non-defining relative clauses (", which...") and conditional hypotheticals ("Were governments to...").`);
    } else if (weakestName === 'Coherence & Cohesion') {
      suggestions.push(`To lift Coherence & Cohesion from ${weakestBand.toFixed(1)} to ${(weakestBand + 0.5).toFixed(1)}, start every body paragraph with a clear topic sentence and link sentences with referencing ("this trend", "such measures") rather than mechanical linkers at the start of every sentence.`);
    } else {
      suggestions.push(
        isTask1
          ? `To lift Task Achievement from ${weakestBand.toFixed(1)} to ${(weakestBand + 0.5).toFixed(1)}, group similar figures together instead of listing points chronologically and contrast extremes directly.`
          : `To lift Task Response from ${weakestBand.toFixed(1)} to ${(weakestBand + 0.5).toFixed(1)}, make sure every body paragraph states a clear central reason, explains *why*, and proves it with a specific real-world example.`
      );
    }
  }

  return suggestions.slice(0, 6);
}

function applyTaskAchievementCaps(criteria, band, isWrongGenre, isOffTopic) {
  const ta = criteria.taskAchievement;
  const capped = { ...criteria };
  let cappedBand = band;

  if (ta <= 2.0) {
    capped.coherenceCohesion = Math.min(capped.coherenceCohesion, 3.0);
    capped.lexicalResource = Math.min(capped.lexicalResource, 3.0);
    capped.grammaticalRange = Math.min(capped.grammaticalRange, 3.0);
    cappedBand = Math.min(cappedBand, 2.5);
  } else if (ta <= 3.0 || isWrongGenre || isOffTopic) {
    const capSub = ta <= 2.5 ? 4.0 : 4.5;
    capped.coherenceCohesion = Math.min(capped.coherenceCohesion, capSub);
    capped.lexicalResource = Math.min(capped.lexicalResource, capSub + 0.5);
    capped.grammaticalRange = Math.min(capped.grammaticalRange, capSub + 0.5);
    cappedBand = Math.min(combineBands([
      capped.taskAchievement,
      capped.coherenceCohesion,
      capped.lexicalResource,
      capped.grammaticalRange,
    ]), ta + 1.0, 3.5);
  } else if (ta <= 4.0) {
    cappedBand = Math.min(cappedBand, ta + 1.0);
  } else if (ta <= 5.0) {
    cappedBand = Math.min(cappedBand, ta + 1.5);
  }

  return { criteria: capped, band: clampBand(cappedBand) };
}

function gradeTask(text, isTask1, promptText = '', promptTypeHint = '', taskRubric = null) {
  if (!text || !text.trim()) return null;
  const cleaned = cleanText(text);
  const a = analyzeText(cleaned, isTask1, promptText, promptTypeHint, taskRubric);
  const taskAchievement = scoreTaskAchievement(a, isTask1);
  const coherenceCohesion = scoreCoherenceCohesion(a, isTask1);
  const lexicalResource = scoreLexicalResource(a, isTask1);
  const grammaticalRange = scoreGrammar(a);
  let band = combineBands([taskAchievement.band, coherenceCohesion.band, lexicalResource.band, grammaticalRange.band]);

  const rawCriteria = {
    taskAchievement: taskAchievement.band,
    coherenceCohesion: coherenceCohesion.band,
    lexicalResource: lexicalResource.band,
    grammaticalRange: grammaticalRange.band,
  };

  // Cap criteria & task band when Task Achievement fails (gibberish / spam / prompt or model copy / off-topic / wrong genre)
  const isWrongGenre = a.isWrongGenreForTask1 || a.isWrongGenreForTask2;
  const isHeavyModelCopy = Boolean(a.modelCopy && a.modelCopy.isHeavyModelCopy);
  const cappedResult = applyTaskAchievementCaps(
    rawCriteria,
    band,
    isWrongGenre || a.integrity.isHeavyPromptCopy || a.integrity.isSpamRepetition || isHeavyModelCopy,
    a.isSeverelyOffTopic
  );
  const criteria = cappedResult.criteria;
  band = Math.min(cappedResult.band, 8.5);

  if (a.integrity.isGibberish) {
    criteria.taskAchievement = 1.0;
    criteria.coherenceCohesion = 1.0;
    criteria.lexicalResource = 1.0;
    criteria.grammaticalRange = 1.0;
    band = 1.0;
  } else if (isHeavyModelCopy) {
    criteria.taskAchievement = Math.min(criteria.taskAchievement, 1.5);
    criteria.coherenceCohesion = Math.min(criteria.coherenceCohesion, 2.5);
    criteria.lexicalResource = Math.min(criteria.lexicalResource, 2.5);
    criteria.grammaticalRange = Math.min(criteria.grammaticalRange, 2.5);
    band = Math.min(band, 2.0);
  } else if (a.effectiveWordCount < (isTask1 ? 40 : 60)) {
    band = Math.min(band, 2.5);
  } else if (a.effectiveWordCount < (isTask1 ? 75 : 120)) {
    band = Math.min(band, 3.5);
  } else if (a.effectiveWordCount < (isTask1 ? 120 : 200)) {
    band = Math.min(band, 5.0);
  } else if (a.effectiveWordCount < (isTask1 ? 150 : 250)) {
    band = Math.min(band, 6.0);
  }

  const notes = {
    taskAchievement: taskAchievement.notes,
    coherenceCohesion: coherenceCohesion.notes,
    lexicalResource: lexicalResource.notes,
    grammaticalRange: grammaticalRange.notes,
  };

  return {
    band,
    wordCount: a.wordCount,
    criteria,
    notes,
    strengths: buildStrengths(a, isTask1, criteria),
    suggestions: buildSuggestions(a, isTask1, criteria, notes, band),
    stats: {
      paragraphWordCounts: a.paragraphWordCounts,
      avgSentenceLength: Number(a.avgSentenceLength.toFixed(1)),
      academicWordsFound: a.academicWordsFound.slice(0, 10),
      repeatedWords: a.repeatedWords,
      weakPhrasesFound: a.weakPhrasesFound,
      isWrongGenreForTask1: a.isWrongGenreForTask1,
      isSeverelyOffTopic: a.isSeverelyOffTopic,
      modelSimilarity: a.modelSimilarity ? a.modelSimilarity.combined : null,
      modelCopyRatio: a.modelCopy ? a.modelCopy.copiedRatio : null,
      paraphrasedKeywords: a.promptAlignment ? a.promptAlignment.paraphrasedMatches : [],
      factCheck: a.factCheck ? {
        kind: a.factCheck.kind,
        entityCoverage: a.factCheck.entityCoverage,
        missedEntities: a.factCheck.missedEntities,
        outOfRangeNumbers: a.factCheck.outOfRangeNumbers,
        unexpectedYears: a.factCheck.unexpectedYears,
      } : null,
      discourse: a.discourse ? {
        cohesionRatio: a.discourse.cohesionRatio,
        isDisjointed: a.discourse.isDisjointed,
        hasStanceContradiction: Boolean(a.discourse.stance && a.discourse.stance.hasStanceContradiction),
        missedPromptParts: a.discourse.multiPart ? a.discourse.multiPart.missedParts : [],
        clichesFound: a.discourse.cliches,
        overviewDataDump: Boolean(a.discourse.roles && a.discourse.roles.overviewDataDump),
      } : null,
      deepLanguage: a.deepLanguage ? {
        highBandCollocations: a.deepLanguage.highBandCollocations.slice(0, 6),
        miscollocationCount: a.deepLanguage.miscollocationCount,
        fragmentCount: a.deepLanguage.fragmentCount,
        tenseIssue: a.deepLanguage.tenseCheck ? a.deepLanguage.tenseCheck.issue : null,
        vagueDensity: a.deepLanguage.vagueDensity,
      } : null,
      promptCoverage: a.promptAlignment ? {
        detectedType: a.promptAlignment.detectedType,
        matchedKeywords: a.promptAlignment.matchedKeywords,
        missedKeywords: a.promptAlignment.missedKeywords,
      } : null,
    },
  };
}

// Grades both tasks and combines into the overall Writing band using IELTS's
// real weighting: Task 2 counts for twice as much as Task 1.
function gradeWritingSubmission(writingTask1, writingTask2, options = {}) {
  const {
    testId = '',
    testName = '',
    task1Prompt = '',
    task2Prompt = '',
    task2Type = '',
  } = options || {};
  const rubric = findWritingRubric({ testId, testName, task1Prompt, task2Prompt });
  const task1 = gradeTask(writingTask1, true, task1Prompt, 'task1', rubric ? rubric.task1 : null);
  const task2 = gradeTask(writingTask2, false, task2Prompt, task2Type, rubric ? rubric.task2 : null);

  // Cross-task check 1: duplicate / copy-pasted response across Task 1 & Task 2
  if (task1 && task2) {
    const sim = trigramSimilarity(writingTask1, writingTask2);
    if (sim >= 0.65) {
      const msg = 'Duplicate response detected — the text submitted for Task 1 is nearly identical to your Task 2 essay. IELTS requires a separate data report for Task 1 and essay for Task 2.';
      task1.criteria.taskAchievement = Math.min(task1.criteria.taskAchievement, 1.5);
      task1.criteria.coherenceCohesion = Math.min(task1.criteria.coherenceCohesion, 2.5);
      task1.criteria.lexicalResource = Math.min(task1.criteria.lexicalResource, 2.5);
      task1.criteria.grammaticalRange = Math.min(task1.criteria.grammaticalRange, 2.5);
      task1.band = Math.min(task1.band, 2.0);
      task1.notes.taskAchievement.unshift(msg);
      task1.suggestions.unshift(msg);
      task1.suggestions = task1.suggestions.slice(0, 6);
      task1.strengths = ['Submit an original Academic Task 1 data report instead of pasting your Task 2 essay.'];
    }
  }

  // Cross-task check 2: Task 1 answers Task 2 prompt, OR Task 2 answers Task 1 prompt
  if (task1Prompt && task2Prompt) {
    if (task1) {
      const cleaned1 = cleanText(writingTask1);
      const words1 = tokenizeWords(cleaned1);
      const lower1 = cleaned1.toLowerCase();
      const fit1 = analyzePromptAlignment(lower1, words1, task1Prompt, true, 'task1');
      const fit2 = analyzePromptAlignment(lower1, words1, task2Prompt, false, task2Type);
      if (fit1 && fit2 && fit2.keywords.length >= 3 && fit2.coverageRatio >= 0.35 && fit1.coverageRatio < 0.2 && fit2.coverageRatio >= fit1.coverageRatio + 0.25) {
        const msg = 'Wrong prompt answered — this Task 1 submission matches your Task 2 essay topic rather than the Task 1 chart/diagram prompt.';
        task1.criteria.taskAchievement = Math.min(task1.criteria.taskAchievement, 2.0);
        task1.criteria.coherenceCohesion = Math.min(task1.criteria.coherenceCohesion, 3.0);
        task1.criteria.lexicalResource = Math.min(task1.criteria.lexicalResource, 3.0);
        task1.criteria.grammaticalRange = Math.min(task1.criteria.grammaticalRange, 3.0);
        task1.band = Math.min(task1.band, 2.5);
        if (!task1.notes.taskAchievement.includes(msg)) {
          task1.notes.taskAchievement.unshift(msg);
          task1.suggestions.unshift(msg);
          task1.suggestions = task1.suggestions.slice(0, 6);
        }
        task1.strengths = ['Write a response that specifically describes the Task 1 visual prompt.'];
      }
    }
    if (task2) {
      const cleaned2 = cleanText(writingTask2);
      const words2 = tokenizeWords(cleaned2);
      const lower2 = cleaned2.toLowerCase();
      const fit1 = analyzePromptAlignment(lower2, words2, task1Prompt, true, 'task1');
      const fit2 = analyzePromptAlignment(lower2, words2, task2Prompt, false, task2Type);
      if (fit1 && fit2 && fit1.keywords.length >= 3 && fit1.coverageRatio >= 0.35 && fit2.coverageRatio < 0.2 && fit1.coverageRatio >= fit2.coverageRatio + 0.25) {
        const msg = 'Wrong prompt answered — this Task 2 submission matches your Task 1 chart/diagram topic rather than the Task 2 essay prompt.';
        task2.criteria.taskAchievement = Math.min(task2.criteria.taskAchievement, 2.0);
        task2.criteria.coherenceCohesion = Math.min(task2.criteria.coherenceCohesion, 3.0);
        task2.criteria.lexicalResource = Math.min(task2.criteria.lexicalResource, 3.0);
        task2.criteria.grammaticalRange = Math.min(task2.criteria.grammaticalRange, 3.0);
        task2.band = Math.min(task2.band, 2.5);
        if (!task2.notes.taskAchievement.includes(msg)) {
          task2.notes.taskAchievement.unshift(msg);
          task2.suggestions.unshift(msg);
          task2.suggestions = task2.suggestions.slice(0, 6);
        }
        task2.strengths = ['Write an essay that specifically answers the Task 2 prompt.'];
      }
    }
  }

  let overallBand = null;
  if (task1 && task2) overallBand = combineBands([task1.band, task2.band, task2.band]);
  else if (task2) overallBand = task2.band;
  else if (task1) overallBand = task1.band;
  if (overallBand !== null) overallBand = Math.min(overallBand, 8.5);

  return {
    task1,
    task2,
    overallBand,
    disclaimer: 'This is an automated, rule-based evaluation (no AI/LLM involved) tailored to your essay text and prompt — it inspects word repetition, academic vocabulary, grammar patterns, paragraph balance, and prompt coverage against IELTS descriptors. A tutor can review and override this score at any time.',
  };
}

module.exports = { gradeWritingSubmission, analyzeText };
