// api/_lib/writingSemantics.js
// Deterministic non-AI semantic grading helpers:
//   Layer 2: IELTS synonym & paraphrase concept clusters
//   Layer 1: Concept-aware TF-IDF cosine similarity, Band 9 model copy check,
//            and Task 1 fact/entity/number/trend verification.

const SEMANTIC_STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'are', 'was', 'were', 'have', 'has', 'had',
  'not', 'but', 'from', 'they', 'their', 'them', 'there', 'here', 'which', 'what', 'when',
  'where', 'who', 'will', 'would', 'could', 'should', 'can', 'may', 'might', 'must', 'into',
  'onto', 'about', 'over', 'under', 'between', 'among', 'through', 'during', 'before', 'after',
  'above', 'below', 'than', 'then', 'also', 'more', 'most', 'some', 'such', 'only', 'very',
  'just', 'even', 'both', 'each', 'other', 'another', 'while', 'whereas', 'because', 'since',
  'although', 'though', 'however', 'therefore', 'thus', 'moreover', 'furthermore', 'overall',
  'been', 'being', 'does', 'did', 'done', 'make', 'made', 'take', 'took', 'give', 'gave',
  'given', 'shows', 'show', 'shown', 'illustrates', 'illustrate', 'below', 'graph', 'chart',
  'charts', 'table', 'tables', 'diagram', 'information', 'summarise', 'summarize', 'selecting',
  'reporting', 'main', 'features', 'comparisons', 'relevant', 'write', 'least', 'words',
  'essay', 'agree', 'disagree', 'extent', 'discuss', 'views', 'opinion', 'reasons', 'answer',
  'include', 'examples', 'knowledge', 'experience', 'approximately', 'around', 'roughly',
  'nearly', 'almost', 'slightly', 'respectively', 'figure', 'figures', 'data', 'number',
  'numbers', 'total', 'average', 'period', 'year', 'years', 'time', 'first', 'second', 'third',
]);

// Curated IELTS concept clusters (Layer 2).
// Single words are matched by exact token or safe prefix stem; multi-word phrases
// are matched with substring word-boundary checks on lowercased text.
const CONCEPT_CLUSTERS = {
  // ---- Core Task 2 & Task 1 Topic Themes ----
  urbanization: [
    'city', 'cities', 'urban', 'urbanization', 'urbanisation', 'metropolitan', 'metropolis',
    'municipal', 'town', 'towns', 'city dwellers', 'urban dwellers', 'urban population',
    'urban residents', 'suburb', 'suburbs', 'suburban', 'downtown', 'inner city', 'megacity',
    'megacities', 'urban areas', 'urban centres', 'urban centers',
  ],
  rural: [
    'rural', 'countryside', 'village', 'villages', 'remote', 'agrarian', 'provincial',
    'non-urban', 'farming areas', 'rural communities', 'rural areas',
  ],
  population: [
    'population', 'populations', 'residents', 'inhabitants', 'citizens', 'dwellers', 'people',
    'individuals', 'populace', 'demographics', 'demographic', 'public', 'locals', 'headcount',
    'living in', 'residing in', 'natives', 'communities', 'community',
  ],
  countries: [
    'country', 'countries', 'nation', 'nations', 'national', 'state', 'states', 'territory',
    'region', 'regions', 'regional', 'economy', 'economies', 'sovereign', 'homeland',
  ],
  asia: [
    'asia', 'asian', 'southeast asian', 'east asian', 'malaysia', 'philippines', 'thailand',
    'indonesia', 'china', 'japan', 'india', 'korea', 'vietnam', 'singapore',
  ],
  usa: [
    'usa', 'american', 'americans', 'united states', 'u.s.', 'u.s.a',
  ],
  uk: [
    'britain', 'british', 'united kingdom', 'england', 'english', 'scotland', 'wales',
  ],
  household_income: [
    'household', 'households', 'family', 'families', 'home', 'homes', 'domestic', 'income',
    'incomes', 'earnings', 'salary', 'salaries', 'wage', 'wages', 'affluent', 'wealth',
    'wealthy', 'rich', 'poor', 'low-income', 'high-income', 'middle-income', 'bracket', 'brackets',
    'pay', 'revenue', 'financial', 'prosperous',
  ],
  spending_economy: [
    'spend', 'spending', 'expenditure', 'expense', 'expenses', 'cost', 'costs', 'price', 'prices',
    'pricing', 'budget', 'budgets', 'money', 'monetary', 'fund', 'funds', 'funding', 'invest',
    'investment', 'economic', 'economy', 'financial', 'finance', 'tax', 'taxes', 'taxation',
    'afford', 'affordable', 'expensive', 'costly', 'cheap', 'inexpensive', 'purchase', 'buying',
    'consumer', 'consumers', 'consumption', 'market', 'markets', 'profit', 'profits', 'value',
    'inflation', 'subsidy', 'subsidies', 'allocate', 'allocation',
  ],
  education: [
    'education', 'educational', 'school', 'schools', 'schooling', 'university', 'universities',
    'college', 'colleges', 'academic', 'academics', 'student', 'students', 'pupil', 'pupils',
    'learner', 'learners', 'teacher', 'teachers', 'educator', 'educators', 'professor',
    'tuition', 'curriculum', 'curricula', 'syllabus', 'degree', 'degrees', 'graduate',
    'graduates', 'literacy', 'study', 'studying', 'learn', 'learning', 'classroom', 'lecture',
    'scholar', 'scholarship', 'training', 'qualification', 'qualifications', 'pedagogy',
    'tertiary', 'primary school', 'secondary school', 'higher education',
  ],
  science_research: [
    'science', 'scientific', 'scientist', 'scientists', 'research', 'researcher', 'researchers',
    'experiment', 'experiments', 'discovery', 'discoveries', 'innovation', 'innovative',
    'laboratory', 'study', 'studies', 'evidence', 'empirical', 'invention', 'inventions',
    'breakthrough', 'breakthroughs', 'advance', 'advancement', 'advances', 'space exploration',
    'astronomy', 'biotechnology', 'genetics',
  ],
  technology_digital: [
    'technology', 'technological', 'tech', 'digital', 'computer', 'computers', 'computing',
    'internet', 'online', 'cyber', 'software', 'device', 'devices', 'smartphone', 'smartphones',
    'mobile phone', 'screen', 'screens', 'screen time', 'automation', 'automated', 'robot',
    'robots', 'robotics', 'artificial intelligence', 'algorithm', 'algorithms', 'virtual',
    'electronic', 'electronics', 'broadband', 'connectivity', 'web', 'website', 'social media',
    'application', 'applications', 'platform', 'platforms', 'gadget', 'gadgets', 'machine',
    'machinery',
  ],
  environment_climate: [
    'environment', 'environmental', 'climate', 'climate change', 'global warming', 'ecology',
    'ecological', 'ecosystem', 'ecosystems', 'pollution', 'pollute', 'pollutants', 'emission',
    'emissions', 'carbon', 'greenhouse', 'sustainable', 'sustainability', 'nature', 'natural',
    'wildlife', 'biodiversity', 'deforestation', 'conservation', 'conserve', 'protect',
    'protection', 'planet', 'earth', 'habitat', 'habitats', 'endangered', 'species', 'green',
    'eco-friendly', 'contamination', 'smog', 'ozone',
  ],
  energy_power: [
    'energy', 'electricity', 'electrical', 'power', 'renewable', 'renewables', 'solar', 'wind',
    'hydro', 'hydroelectric', 'nuclear', 'fossil', 'fossil fuel', 'fossil fuels', 'coal', 'oil',
    'petroleum', 'gas', 'natural gas', 'fuel', 'fuels', 'biofuel', 'ethanol', 'biomass',
    'geothermal', 'generation', 'generated', 'generate', 'turbine', 'turbines', 'grid', 'watt',
  ],
  waste_recycling: [
    'waste', 'rubbish', 'garbage', 'trash', 'litter', 'landfill', 'landfills', 'recycle',
    'recycling', 'recycled', 'compost', 'composting', 'incineration', 'incinerate', 'disposal',
    'dispose', 'plastic', 'plastics', 'packaging', 'sewage', 'refuse', 'reusable', 'reuse',
  ],
  transport_mobility: [
    'transport', 'transportation', 'traffic', 'commute', 'commuting', 'commuter', 'commuters',
    'travel', 'travelling', 'traveling', 'vehicle', 'vehicles', 'car', 'cars', 'automobile',
    'automobiles', 'electric vehicle', 'electric vehicles', 'ev', 'evs', 'bus', 'buses',
    'train', 'trains', 'rail', 'railway', 'subway', 'metro', 'bicycle', 'bicycles', 'bike',
    'bikes', 'cycling', 'cyclist', 'cyclists', 'pedestrian', 'pedestrians', 'walking', 'road',
    'roads', 'highway', 'congestion', 'flight', 'flights', 'aviation', 'airline', 'airlines',
    'public transport', 'mass transit', 'transit', 'shipping', 'harbour', 'harbor', 'port',
    'ferry', 'ferries', 'boat', 'boats', 'yacht', 'marina', 'dock',
  ],
  health_medicine: [
    'health', 'healthy', 'healthcare', 'medical', 'medicine', 'hospital', 'hospitals', 'doctor',
    'doctors', 'physician', 'nurse', 'clinic', 'disease', 'diseases', 'illness', 'illnesses',
    'sickness', 'mental health', 'wellbeing', 'well-being', 'fitness', 'exercise', 'obesity',
    'overweight', 'diet', 'dietary', 'nutrition', 'nutritious', 'life expectancy', 'lifespan',
    'longevity', 'mortality', 'treatment', 'therapy', 'vaccine', 'prevention', 'preventive',
    'sedentary', 'stress', 'anxiety', 'depression', 'sanitation', 'hygiene', 'patient', 'patients',
  ],
  food_agriculture: [
    'food', 'foods', 'meal', 'meals', 'grocery', 'groceries', 'agriculture', 'agricultural',
    'farm', 'farms', 'farming', 'farmer', 'farmers', 'crop', 'crops', 'harvest', 'harvesting',
    'livestock', 'cattle', 'sheep', 'barn', 'orchard', 'pasture', 'soil', 'irrigation',
    'supermarket', 'organic', 'fast food', 'processed food', 'sugar', 'meat', 'vegetarian',
    'import', 'imported', 'produce', 'plant', 'plants', 'cellulose', 'corn', 'sugarcane',
  ],
  work_employment: [
    'work', 'working', 'worker', 'workers', 'job', 'jobs', 'career', 'careers', 'employment',
    'employed', 'unemployment', 'unemployed', 'employee', 'employees', 'employer', 'employers',
    'workplace', 'occupation', 'profession', 'professional', 'professionals', 'labour', 'labor',
    'workforce', 'staff', 'office', 'remote work', 'telecommuting', 'work-life', 'retirement',
    'retire', 'pension', 'business', 'businesses', 'company', 'companies', 'corporation',
    'corporate', 'firm', 'firms', 'enterprise', 'entrepreneur', 'productivity', 'colleague',
    'promotion', 'hiring', 'industry', 'industries', 'industrial', 'sector',
  ],
  chores_gender: [
    'chore', 'chores', 'housework', 'domestic', 'cleaning', 'cooking', 'childcare', 'laundry',
    'gardening', 'maintenance', 'errands', 'unpaid', 'men', 'male', 'males', 'women', 'female',
    'females', 'gender', 'husband', 'wife', 'spouse', 'partner', 'father', 'mother', 'equality',
    'inequality', 'disparity', 'gap', 'division of labour',
  ],
  government_policy: [
    'government', 'governments', 'authority', 'authorities', 'state', 'official', 'officials',
    'policy', 'policies', 'policymaker', 'policymakers', 'law', 'laws', 'legal', 'legislation',
    'legislate', 'regulation', 'regulations', 'regulate', 'ban', 'prohibit', 'restrict',
    'restriction', 'rule', 'rules', 'minister', 'council', 'parliament', 'public sector',
    'municipality', 'measure', 'measures', 'initiative', 'initiatives', 'campaign', 'enforce',
    'enforcement', 'intervention',
  ],
  crime_justice: [
    'crime', 'crimes', 'criminal', 'criminals', 'offence', 'offense', 'offender', 'offenders',
    'illegal', 'unlawful', 'lawbreaker', 'prison', 'jail', 'incarceration', 'imprisonment',
    'punish', 'punishment', 'penalty', 'penalties', 'fine', 'fines', 'police', 'policing',
    'court', 'judge', 'justice', 'rehabilitation', 'rehabilitate', 'deter', 'deterrent',
    'reoffend', 'recidivism', 'violence', 'violent', 'theft', 'fraud', 'safety', 'security',
  ],
  youth_children: [
    'child', 'children', 'childhood', 'kid', 'kids', 'young', 'youth', 'youths', 'youngsters',
    'teen', 'teens', 'teenager', 'teenagers', 'adolescent', 'adolescents', 'juvenile', 'minor',
    'young people', 'younger generation', 'parent', 'parents', 'parenting', 'upbringing',
    'family', 'offspring', 'toddler', 'infant',
  ],
  elderly_ageing: [
    'old', 'older', 'elderly', 'aged', 'ageing', 'aging', 'senior', 'seniors', 'retiree',
    'retirees', 'pensioner', 'pensioners', 'older generation', 'older adults', 'older people',
    'age group', 'age groups', 'adult', 'adults', 'middle-aged', 'generation', 'generations',
  ],
  media_advertising: [
    'media', 'news', 'newspaper', 'newspapers', 'journalism', 'journalist', 'press', 'broadcast',
    'television', 'radio', 'magazine', 'advertising', 'advertisement', 'advertisements',
    'advert', 'adverts', 'marketing', 'commercial', 'commercials', 'promotion', 'brand',
    'brands', 'celebrity', 'celebrities', 'famous', 'fame', 'influencer', 'publicity',
    'information', 'misinformation', 'fake news', 'propaganda', 'censorship', 'entertainment',
  ],
  culture_history_arts: [
    'culture', 'cultural', 'tradition', 'traditions', 'traditional', 'heritage', 'history',
    'historical', 'historic', 'ancient', 'past', 'modern', 'contemporary', 'museum', 'museums',
    'gallery', 'galleries', 'library', 'libraries', 'book', 'books', 'reading', 'literature',
    'fiction', 'non-fiction', 'art', 'arts', 'artistic', 'artist', 'artists', 'music', 'musical',
    'dance', 'dancing', 'ballet', 'theatre', 'theater', 'film', 'cinema', 'festival', 'custom',
    'customs', 'identity', 'language', 'languages', 'bilingual', 'linguistic', 'architecture',
    'building', 'buildings', 'monument', 'monuments', 'preserve', 'preservation',
  ],
  housing_buildings: [
    'house', 'houses', 'housing', 'home', 'homes', 'accommodation', 'apartment', 'apartments',
    'flat', 'flats', 'property', 'real estate', 'rent', 'rental', 'mortgage', 'building',
    'buildings', 'construction', 'construct', 'redevelop', 'redevelopment', 'renovate',
    'renovation', 'structure', 'room', 'rooms', 'hall', 'facility', 'facilities', 'amenity',
    'amenities', 'site', 'floor plan', 'layout', 'design', 'interior', 'space', 'park', 'parking',
    'cafe', 'shop', 'shops', 'hotel', 'desk', 'entrance', 'area', 'zone', 'studio', 'venue',
  ],
  leisure_sports: [
    'leisure', 'recreation', 'recreational', 'hobby', 'hobbies', 'free time', 'spare time',
    'pastime', 'activity', 'activities', 'participant', 'participants', 'participate', 'club',
    'clubs', 'social centre', 'social center', 'sport', 'sports', 'sporting', 'athlete',
    'athletes', 'athletic', 'competition', 'competitive', 'team', 'martial arts', 'swimming',
    'tennis', 'gym', 'game', 'games', 'gaming', 'play', 'playing', 'tourism', 'tourist',
    'tourists', 'holiday', 'holidays', 'vacation', 'visitor', 'visitors', 'destination',
  ],
  society_community: [
    'society', 'societal', 'social', 'community', 'communities', 'public', 'citizen', 'citizens',
    'individual', 'individuals', 'personal', 'collective', 'relationship', 'relationships',
    'friendship', 'interaction', 'interact', 'communication', 'communicate', 'isolation',
    'lonely', 'loneliness', 'support', 'charity', 'volunteer', 'volunteering', 'welfare',
    'poverty', 'poor', 'homeless', 'inequality', 'globalization', 'globalisation', 'global',
    'international', 'worldwide', 'developed', 'developing', 'human', 'humanity', 'humankind',
    'lifestyle', 'lifestyles', 'living standards', 'quality of life', 'happiness', 'success',
    'successful', 'achievement', 'ambition', 'freedom', 'privacy', 'responsibility',
  ],
  manufacturing_materials: [
    'manufacture', 'manufactured', 'manufacturing', 'produce', 'produced', 'production',
    'process', 'processing', 'processed', 'make', 'making', 'fabric', 'textile', 'cloth',
    'clothing', 'garment', 'fibre', 'fibres', 'fiber', 'fibers', 'yarn', 'thread', 'weave',
    'weaving', 'woven', 'spin', 'spinning', 'bamboo', 'pulp', 'crush', 'crushed', 'strip',
    'strips', 'filter', 'filtered', 'chemical', 'chemicals', 'ferment', 'fermentation',
    'microbe', 'microbes', 'sugar', 'sugars', 'liquid', 'solid', 'metal', 'metals', 'copper',
    'nickel', 'zinc', 'commodity', 'commodities', 'raw material', 'factory', 'factories',
    'plant', 'equipment', 'goods', 'product', 'products',
  ],

  // ---- Task 1 Analytical / Trend / Spatial / Process Clusters ----
  trend_increase: [
    'increase', 'increased', 'increasing', 'increases', 'rise', 'rose', 'risen', 'rising',
    'grow', 'grew', 'grown', 'growing', 'growth', 'climb', 'climbed', 'climbing', 'surge',
    'surged', 'soar', 'soared', 'jump', 'jumped', 'escalate', 'escalated', 'expand', 'expanded',
    'expansion', 'upward', 'higher', 'double', 'doubled', 'triple', 'tripled', 'rocket',
    'rocketed', 'gain', 'gained', 'boost', 'advance', 'outpace',
  ],
  trend_decrease: [
    'decrease', 'decreased', 'decreasing', 'decreases', 'fall', 'fell', 'fallen', 'falling',
    'drop', 'dropped', 'dropping', 'decline', 'declined', 'declining', 'dip', 'dipped',
    'plunge', 'plunged', 'plummet', 'plummeted', 'shrink', 'shrank', 'shrinking', 'reduce',
    'reduced', 'reduction', 'downward', 'lower', 'halve', 'halved', 'slump', 'slumped',
    'contract', 'contracted', 'tumble', 'dwindle', 'lessen',
  ],
  trend_stable: [
    'stable', 'stability', 'steady', 'steadily', 'constant', 'constantly', 'unchanged',
    'remain', 'remained', 'plateau', 'plateaued', 'level off', 'levelled off', 'leveled off',
    'flat', 'stagnant', 'stagnated', 'consistent', 'consistently', 'static', 'maintained',
  ],
  trend_fluctuate: [
    'fluctuate', 'fluctuated', 'fluctuating', 'fluctuation', 'fluctuations', 'vary', 'varied',
    'varying', 'variation', 'volatile', 'volatility', 'erratic', 'unstable', 'oscillate',
    'irregular', 'up and down', 'peaks and troughs',
  ],
  trend_peak_low: [
    'peak', 'peaked', 'highest', 'maximum', 'top', 'topped', 'dominant', 'leading', 'largest',
    'majority', 'lowest', 'minimum', 'bottom', 'bottomed', 'trough', 'smallest', 'minority',
    'least', 'surpass', 'surpassed', 'overtake', 'overtook', 'exceed', 'exceeded', 'outnumber',
  ],
  proportion_share: [
    'percentage', 'percentages', 'percent', 'proportion', 'proportions', 'share', 'shares',
    'rate', 'rates', 'ratio', 'fraction', 'breakdown', 'distribution', 'segment', 'portion',
    'account for', 'accounted for', 'accounting for', 'constitute', 'constituted', 'represent',
    'represented', 'comprise', 'comprised', 'half', 'quarter', 'third', 'two-thirds',
  ],
  projection_future: [
    'predict', 'predicted', 'prediction', 'predictions', 'project', 'projected', 'projection',
    'projections', 'forecast', 'forecasted', 'estimate', 'estimated', 'expect', 'expected',
    'anticipate', 'anticipated', 'future', 'likely to', 'set to', 'by 2030', 'by 2040', 'by 2050',
  ],
  map_change: [
    'north', 'south', 'east', 'west', 'northern', 'southern', 'eastern', 'western', 'northeast',
    'northwest', 'southeast', 'southwest', 'centre', 'center', 'central', 'adjacent', 'opposite',
    'corner', 'entrance', 'replaced', 'replace', 'converted', 'convert', 'transformed',
    'relocated', 'relocate', 'moved', 'demolished', 'demolish', 'removed', 'remove', 'knocked down',
    'added', 'built', 'constructed', 'erected', 'introduced', 'expanded', 'enlarged', 'extended',
    'modernised', 'modernized', 'redeveloped', 'remained', 'unchanged', 'retained',
  ],
  process_sequence: [
    'first', 'firstly', 'initially', 'begins', 'begin', 'starts', 'start', 'next', 'then',
    'subsequently', 'afterwards', 'following', 'after', 'once', 'before', 'meanwhile', 'finally',
    'lastly', 'eventually', 'stage', 'stages', 'step', 'steps', 'phase', 'phases', 'cycle',
    'cyclical', 'linear', 'harvested', 'transported', 'heated', 'cooled', 'mixed', 'crushed',
    'filtered', 'dried', 'packaged', 'delivered', 'stored',
  ],
  cause_benefit_risk: [
    'advantage', 'advantages', 'benefit', 'benefits', 'beneficial', 'merit', 'merits',
    'positive', 'strength', 'upside', 'pro', 'pros', 'helpful', 'valuable', 'useful',
    'disadvantage', 'disadvantages', 'drawback', 'drawbacks', 'negative', 'downside', 'risk',
    'risks', 'harm', 'harmful', 'danger', 'dangerous', 'threat', 'problem', 'problems', 'issue',
    'issues', 'challenge', 'challenges', 'difficulty', 'difficulties', 'obstacle', 'concern',
    'solution', 'solutions', 'remedy', 'resolve', 'tackle', 'address', 'mitigate', 'alleviate',
    'prevent', 'improve', 'improvement', 'enhance', 'cause', 'causes', 'reason', 'reasons',
    'factor', 'factors', 'consequence', 'consequences', 'impact', 'effect', 'effects', 'result',
  ],
  important_change: [
    'important', 'importance', 'essential', 'vital', 'crucial', 'critical', 'significant',
    'key', 'major', 'fundamental', 'necessary', 'indispensable', 'priority', 'worthwhile',
    'change', 'changes', 'changing', 'shift', 'trend', 'trends', 'develop', 'development',
    'evolve', 'evolution', 'transform', 'transformation', 'modernise', 'modernize', 'progress',
  ],
};

// Build fast reverse lookup indexes at module load.
const WORD_TO_CONCEPTS = new Map();
const PHRASE_CONCEPTS = [];

function normalizeToken(word) {
  return String(word || '').toLowerCase().replace(/^'+|'+$/g, '');
}

function lightStem(word) {
  const w = normalizeToken(word);
  if (w.length <= 4) return w;
  if (w === 'statement' || w === 'statements') return 'statement';
  if (w.endsWith('ies') && w.length > 5) return w.slice(0, -3) + 'y';
  if (w.endsWith('ing') && w.length > 6) return w.slice(0, -3);
  if (w.endsWith('ied') && w.length > 5) return w.slice(0, -3) + 'y';
  if (w.endsWith('tion') && w.length > 6) return w.slice(0, -4);
  if (w.endsWith('sion') && w.length > 6) return w.slice(0, -4);
  if (w.endsWith('ment') && w.length > 6) return w.slice(0, -4);
  if (w.endsWith('ness') && w.length > 6) return w.slice(0, -4);
  if (w.endsWith('able') && w.length > 6) return w.slice(0, -4);
  if (w.endsWith('ible') && w.length > 6) return w.slice(0, -4);
  if (w.endsWith('ally') && w.length > 6) return w.slice(0, -4);
  if (w.endsWith('ed') && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('es') && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('ly') && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('er') && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && w.length > 4) return w.slice(0, -1);
  return w;
}

const STEM_TO_CONCEPTS = new Map();

for (const [conceptId, terms] of Object.entries(CONCEPT_CLUSTERS)) {
  for (const raw of terms) {
    const t = raw.toLowerCase().trim();
    if (!t) continue;
    if (t.includes(' ') || t.includes('.')) {
      PHRASE_CONCEPTS.push({ phrase: t, conceptId });
    } else {
      if (!WORD_TO_CONCEPTS.has(t)) WORD_TO_CONCEPTS.set(t, new Set());
      WORD_TO_CONCEPTS.get(t).add(conceptId);
      const st = lightStem(t);
      if (st.length >= 4) {
        if (!STEM_TO_CONCEPTS.has(st)) STEM_TO_CONCEPTS.set(st, new Set());
        STEM_TO_CONCEPTS.get(st).add(conceptId);
      }
    }
  }
}

function getConceptsForWord(word) {
  const w = normalizeToken(word);
  if (!w) return [];
  const exact = WORD_TO_CONCEPTS.get(w);
  if (exact) return [...exact];
  const st = lightStem(w);
  const stemmed = STEM_TO_CONCEPTS.get(st);
  return stemmed ? [...stemmed] : [];
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasPhrase(lowerText, phrase) {
  if (!lowerText.includes(phrase)) return false;
  const rx = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(phrase)}(?:$|[^a-z0-9])`, 'i');
  return rx.test(lowerText);
}

// Returns Map<conceptId, sampleMatchedTerm>
function extractConcepts(lowerText, words) {
  const found = new Map();
  for (const w of words) {
    const cids = getConceptsForWord(w);
    for (const cid of cids) {
      if (!found.has(cid)) found.set(cid, w);
    }
  }
  for (const { phrase, conceptId } of PHRASE_CONCEPTS) {
    if (!found.has(conceptId) && hasPhrase(lowerText, phrase)) {
      found.set(conceptId, phrase);
    }
  }
  return found;
}

// Layer 2: Prompt keyword coverage with synonym & paraphrase recognition.
function semanticKeywordMatch(promptKeywords, lowerText, words) {
  const wordSet = new Set(words);
  const studentStems = new Set(words.map(lightStem));
  const studentConcepts = extractConcepts(lowerText, words);

  const exactMatches = [];
  const paraphrasedMatches = [];
  const matchedKeywords = [];
  const missedKeywords = [];

  for (const kw of promptKeywords) {
    const norm = normalizeToken(kw);
    const stem = norm.length >= 6 ? norm.slice(0, norm.length - 2) : norm.slice(0, Math.max(4, norm.length - 1));
    const lStem = lightStem(norm);
    const isExact =
      wordSet.has(norm) ||
      (lStem.length >= 4 && studentStems.has(lStem)) ||
      words.some(w => w.length >= 4 && w.startsWith(stem));

    if (isExact) {
      exactMatches.push(kw);
      matchedKeywords.push(kw);
      continue;
    }

    const kwConcepts = getConceptsForWord(norm);
    let paraHit = null;
    for (const cid of kwConcepts) {
      if (studentConcepts.has(cid)) {
        paraHit = { keyword: kw, matchedVia: studentConcepts.get(cid), concept: cid };
        break;
      }
    }

    if (paraHit) {
      paraphrasedMatches.push(paraHit);
      matchedKeywords.push(kw);
    } else {
      missedKeywords.push(kw);
    }
  }

  const total = promptKeywords.length;
  const coverageRatio = total ? matchedKeywords.length / total : 1;
  const paraphraseCount = paraphrasedMatches.length;
  const paraphraseRatio = matchedKeywords.length ? paraphraseCount / matchedKeywords.length : 0;

  return {
    exactMatches,
    paraphrasedMatches,
    matchedKeywords,
    missedKeywords,
    coverageRatio,
    paraphraseCount,
    paraphraseRatio,
  };
}

function tokenizeSimple(text) {
  return (String(text || '').toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) || []);
}

// Builds a weighted term-frequency map combining stemmed content words
// and canonical Layer-2 concept tokens (`@c:<id>`).
function buildTermVector(text, idfMap = null) {
  const lower = String(text || '').toLowerCase();
  const words = tokenizeSimple(lower);
  const vec = new Map();

  for (const w of words) {
    if (w.length < 3 || SEMANTIC_STOPWORDS.has(w)) continue;
    const st = lightStem(w);
    if (st.length < 3 || SEMANTIC_STOPWORDS.has(st)) continue;
    vec.set(st, (vec.get(st) || 0) + 1);

    const cids = getConceptsForWord(w);
    for (const cid of cids) {
      // Skip ultra-generic analytical clusters slightly lower than topic clusters
      const isGeneric = cid === 'important_change' || cid === 'cause_benefit_risk' || cid === 'proportion_share';
      const wgt = isGeneric ? 0.45 : 0.9;
      const key = `@c:${cid}`;
      vec.set(key, (vec.get(key) || 0) + wgt);
    }
  }

  for (const { phrase, conceptId } of PHRASE_CONCEPTS) {
    if (hasPhrase(lower, phrase)) {
      const key = `@c:${conceptId}`;
      vec.set(key, (vec.get(key) || 0) + 0.9);
    }
  }

  // Sublinear TF scaling (1 + log(tf)) * optional IDF
  const out = {};
  for (const [term, tf] of vec.entries()) {
    const subTf = 1 + Math.log(tf);
    const idf = idfMap && typeof idfMap[term] === 'number' ? idfMap[term] : (term.startsWith('@c:') ? 1.1 : 1.0);
    out[term] = Number((subTf * idf).toFixed(4));
  }
  return out;
}

function cosineBetweenVectors(vecA, vecB) {
  if (!vecA || !vecB) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const k of Object.keys(vecA)) {
    const a = vecA[k];
    magA += a * a;
    if (vecB[k]) dot += a * vecB[k];
  }
  for (const k of Object.keys(vecB)) {
    const b = vecB[k];
    magB += b * b;
  }
  if (!magA || !magB) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

// Layer 1: Concept-aware TF-IDF cosine similarity between student text and reference text or precomputed vector.
function computeSemanticCosineSimilarity(studentText, referenceTextOrVec, idfMap = null) {
  const sVec = buildTermVector(studentText, idfMap);
  const rVec = typeof referenceTextOrVec === 'string'
    ? buildTermVector(referenceTextOrVec, idfMap)
    : referenceTextOrVec;
  if (!rVec) return { combined: 0, lexical: 0, concept: 0 };

  const combined = cosineBetweenVectors(sVec, rVec);

  // Also compute pure-lexical and pure-concept breakdown for diagnostics
  const sLex = {}, rLex = {}, sCon = {}, rCon = {};
  for (const [k, v] of Object.entries(sVec)) {
    if (k.startsWith('@c:')) sCon[k] = v; else sLex[k] = v;
  }
  for (const [k, v] of Object.entries(rVec)) {
    if (k.startsWith('@c:')) rCon[k] = v; else rLex[k] = v;
  }
  return {
    combined: Number(combined.toFixed(3)),
    lexical: Number(cosineBetweenVectors(sLex, rLex).toFixed(3)),
    concept: Number(cosineBetweenVectors(sCon, rCon).toFixed(3)),
  };
}

// Fast 32-bit FNV-1a hash for compact 5-gram storage if needed
function fnv1a32(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

function extract5GramHashes(text) {
  const words = tokenizeSimple(text);
  const set = new Set();
  for (let i = 0; i <= words.length - 5; i++) {
    set.add(fnv1a32(words.slice(i, i + 5).join(' ')));
  }
  return set;
}

// Layer 1: Detect pasting/memorizing the Band 9 model answer verbatim.
function detectModelCopy(studentText, model5GramHashes, modelTrigramSample) {
  const words = tokenizeSimple(studentText);
  if (words.length < 25 || !model5GramHashes || !model5GramHashes.length) {
    return { copiedWords: 0, copiedRatio: 0, isPartialModelCopy: false, isHeavyModelCopy: false };
  }
  const refSet = new Set(model5GramHashes);
  const copiedIndices = new Set();
  for (let i = 0; i <= words.length - 5; i++) {
    const h = fnv1a32(words.slice(i, i + 5).join(' '));
    if (refSet.has(h)) {
      for (let k = i; k < i + 5; k++) copiedIndices.add(k);
    }
  }
  const copiedWords = copiedIndices.size;
  const copiedRatio = words.length ? copiedWords / words.length : 0;

  // Also check 3-gram overlap if a compact sample is passed
  let trigramOverlap = 0;
  if (Array.isArray(modelTrigramSample) && modelTrigramSample.length > 0 && words.length >= 25) {
    const refTri = new Set(modelTrigramSample);
    let hits = 0;
    const total = words.length - 2;
    for (let i = 0; i <= words.length - 3; i++) {
      if (refTri.has(fnv1a32(words.slice(i, i + 3).join(' ')))) hits++;
    }
    trigramOverlap = total > 0 ? hits / total : 0;
  }

  const isHeavyModelCopy = (copiedWords >= 45 && copiedRatio >= 0.35) || (trigramOverlap >= 0.30 && copiedWords >= 25);
  const isPartialModelCopy = !isHeavyModelCopy && ((copiedWords >= 24 && copiedRatio >= 0.16) || (trigramOverlap >= 0.18 && copiedWords >= 15));

  return {
    copiedWords,
    copiedRatio: Number(copiedRatio.toFixed(3)),
    isPartialModelCopy,
    isHeavyModelCopy,
  };
}

// Common aliases for proper nouns so "the USA" matches "United States" / "US", etc.
const ENTITY_ALIASES = {
  'us': ['united states', 'usa', 'u.s.', 'u.s.a', 'america', 'american'],
  'usa': ['united states', 'us', 'u.s.', 'america', 'american'],
  'united states': ['us', 'usa', 'u.s.', 'america', 'american'],
  'uk': ['united kingdom', 'britain', 'british', 'england', 'u.k.'],
  'united kingdom': ['uk', 'britain', 'british', 'england'],
  'new york city': ['new york', 'nyc'],
  'manhattan': ['manhattan'],
  'country x': ['country x'],
  'country y': ['country y'],
  'south korea': ['korea', 'korean', 'south korea'],
};

function matchesEntity(lowerText, entity) {
  const e = String(entity || '').toLowerCase().trim();
  if (!e) return false;
  if (hasPhrase(lowerText, e)) return true;
  const aliases = ENTITY_ALIASES[e];
  if (aliases && aliases.some(a => hasPhrase(lowerText, a))) return true;
  // Also allow simple plural/possessive or adjective stem for single-word entities >= 5 chars
  if (!e.includes(' ') && e.length >= 5) {
    const stem = e.endsWith('y') ? e.slice(0, -1) : e.slice(0, e.length - 1);
    const rx = new RegExp(`(?:^|[^a-z])${escapeRegExp(stem)}[a-z]{0,4}(?:$|[^a-z])`, 'i');
    if (rx.test(lowerText)) return true;
  }
  return false;
}

function extractStudentNumbers(text) {
  const src = String(text || '');
  const percentages = [];
  const years = [];
  const otherNumbers = [];

  // Percentages like "45%", "12.5%", "45 percent", "45 per cent"
  const pctRx = /\b(\d+(?:,\d{3})*(?:\.\d+)?)\s*(%|(?:percent|per cent)\b)/gi;
  let m;
  const pctSpans = [];
  while ((m = pctRx.exec(src)) !== null) {
    const val = parseFloat(m[1].replace(/,/g, ''));
    if (!Number.isNaN(val)) {
      percentages.push({ raw: m[0].trim(), val });
      pctSpans.push([m.index, m.index + m[0].length]);
    }
  }

  // Dollar / scaled / standalone numbers
  const numRx = /(?:^|[^a-z0-9.,])(\$?\d+(?:,\d{3})*(?:\.\d+)?)(?:\s*(million|billion|thousand|k|m|bn|st|nd|rd|th))?(?=$|[^a-z0-9%])/gi;
  while ((m = numRx.exec(src)) !== null) {
    const pos = m.index + (m[0].length - (m[1].length + (m[2] ? m[2].length + 1 : 0)));
    if (pctSpans.some(([a, b]) => pos >= a && pos < b)) continue;
    const rawNum = m[1].replace(/[$,]/g, '');
    const suffix = (m[2] || '').toLowerCase();
    // Skip ordinals (1st, 2nd, 3rd, 19th century, etc.)
    if (suffix === 'st' || suffix === 'nd' || suffix === 'rd' || suffix === 'th') continue;
    const baseVal = parseFloat(rawNum);
    if (Number.isNaN(baseVal)) continue;

    // 4-digit years (1750..2100) without dollar sign or decimal or multiplier
    if (!m[1].startsWith('$') && !rawNum.includes('.') && !suffix && baseVal >= 1750 && baseVal <= 2100) {
      years.push(Math.round(baseVal));
      continue;
    }

    // Check immediate surrounding context to skip time-span phrases like "20 years ago", "over 10 years", "3 times"
    const after = src.slice(m.index + m[0].length, m.index + m[0].length + 22).toLowerCase();
    if (/^\s*(year|years|decade|decades|month|months|week|weeks|day|days|time|times|fold|stage|stages|step|steps|group|groups|countr|nation|categor|band|task|paragraph|million-year)/.test(after)) {
      continue;
    }

    let scaled = baseVal;
    if (suffix === 'thousand' || suffix === 'k') scaled = baseVal * 1000;
    else if (suffix === 'million' || suffix === 'm') scaled = baseVal * 1e6;
    else if (suffix === 'billion' || suffix === 'bn') scaled = baseVal * 1e9;

    otherNumbers.push({
      raw: (m[1] + (m[2] ? ' ' + m[2] : '')).trim(),
      val: baseVal,
      scaled,
      hasDollar: m[1].startsWith('$'),
    });
  }

  return { percentages, years: [...new Set(years)], otherNumbers };
}

// Layer 1: Verify Task 1 entities, years, numeric ranges, and trend/spatial/process features.
function verifyTask1Facts(text, lowerText, words, rubricTask1) {
  if (!rubricTask1) return null;

  const kind = rubricTask1.kind || 'data';
  const entities = Array.isArray(rubricTask1.entities) ? rubricTask1.entities : [];
  const matchedEntities = entities.filter(e => matchesEntity(lowerText, e));
  const missedEntities = entities.filter(e => !matchesEntity(lowerText, e));
  const entityCoverage = entities.length ? matchedEntities.length / entities.length : 1;

  const expectedYears = Array.isArray(rubricTask1.years) ? rubricTask1.years : [];
  const { percentages, years: studentYears, otherNumbers } = extractStudentNumbers(text);
  const matchedYears = expectedYears.filter(y => lowerText.includes(String(y)));
  const missedYears = expectedYears.filter(y => !lowerText.includes(String(y)));

  // Check for fabricated years clearly outside chart timeframe (only when rubric has >= 2 years)
  const unexpectedYears = [];
  if (expectedYears.length >= 2) {
    const minY = Math.min(...expectedYears);
    const maxY = Math.max(...expectedYears);
    for (const sy of studentYears) {
      if (sy < minY - 10 || sy > maxY + 10) {
        unexpectedYears.push(sy);
      }
    }
  }

  // Check for clearly out-of-range percentages & data figures (only for `data` tasks)
  const outOfRangeNumbers = [];
  if (kind === 'data') {
    const pctBounds = rubricTask1.pctBounds;
    if (pctBounds && percentages.length > 0) {
      const span = pctBounds.max - pctBounds.min;
      const hasNegativeChange = Boolean(rubricTask1.hasNegativePct);
      for (const p of percentages) {
        // Invalid percentage > 100% is only plausible if prompt shows % growth/change
        if (p.val > 100 && !rubricTask1.isPctChange) {
          outOfRangeNumbers.push(p.raw);
          continue;
        }
        // Allow rounding ±6% around [min, max], OR derived difference <= span + 6%, OR small 100% sum references
        const inRange = p.val >= Math.max(0, pctBounds.min - 6) && p.val <= pctBounds.max + 6;
        const isPlausibleDiff = p.val <= span + 6;
        const isWholeTotal = p.val === 100 || p.val === 50;
        if (!inRange && !isPlausibleDiff && !isWholeTotal && !hasNegativeChange) {
          // Only flag clearly excessive outliers (> max + 12) so rounded estimates aren't punished
          if (p.val > pctBounds.max + 12) {
            outOfRangeNumbers.push(p.raw);
          }
        }
      }
    }

    const numBounds = rubricTask1.numBounds;
    if (numBounds && numBounds.count >= 4 && otherNumbers.length > 0) {
      for (const n of otherNumbers) {
        // Ignore small structural counts 0..12 (e.g., "three countries", "2 hours", "5 categories")
        if (n.val >= 0 && n.val <= 12 && !n.hasDollar) continue;
        // Check raw value AND common unit conversions (÷1000, ×1000, ÷1e6, ×1e6)
        const candidates = [n.val, n.scaled, n.val * 1000, n.val / 1000, n.val * 1e6, n.val / 1e6];
        const minOk = Math.max(0, numBounds.min * 0.5 - 5);
        const maxOk = numBounds.max * 1.45 + 10;
        const diffOk = (numBounds.max - numBounds.min) * 1.2 + 5;
        const sumOk = numBounds.max * 3.5; // allow rough combined sums of 2-3 categories
        const fits = candidates.some(c => (c >= minOk && c <= maxOk) || (c > 0 && c <= diffOk));
        if (!fits && n.val > sumOk && (!pctBounds || n.val > 100)) {
          outOfRangeNumbers.push(n.raw);
        }
      }
    }
  }

  // Dedupe outOfRangeNumbers
  const uniqueOutOfRange = [...new Set(outOfRangeNumbers)].slice(0, 6);

  // Check Task 1 domain-specific vocabulary (trend directions / map changes / process sequence)
  const studentConcepts = extractConcepts(lowerText, words);
  const expectedTrends = Array.isArray(rubricTask1.trends) ? rubricTask1.trends : [];
  const matchedTrends = expectedTrends.filter(t => studentConcepts.has(t));
  const missedTrends = expectedTrends.filter(t => !studentConcepts.has(t));

  const hasMapLanguage = studentConcepts.has('map_change');
  const hasProcessLanguage = studentConcepts.has('process_sequence');

  return {
    kind,
    entitiesTotal: entities.length,
    matchedEntities,
    missedEntities,
    entityCoverage: Number(entityCoverage.toFixed(3)),
    expectedYears,
    matchedYears,
    missedYears,
    unexpectedYears: [...new Set(unexpectedYears)].slice(0, 4),
    outOfRangeNumbers: uniqueOutOfRange,
    expectedTrends,
    matchedTrends,
    missedTrends,
    hasMapLanguage,
    hasProcessLanguage,
  };
}

module.exports = {
  CONCEPT_CLUSTERS,
  SEMANTIC_STOPWORDS,
  lightStem,
  getConceptsForWord,
  extractConcepts,
  semanticKeywordMatch,
  buildTermVector,
  cosineBetweenVectors,
  computeSemanticCosineSimilarity,
  fnv1a32,
  extract5GramHashes,
  detectModelCopy,
  verifyTask1Facts,
  extractStudentNumbers,
  tokenizeSimple,
};
