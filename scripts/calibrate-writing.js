#!/usr/bin/env node
/**
 * scripts/calibrate-writing.js
 * Deterministic calibration & strictness verification suite for Academic IELTS Writing
 * (Task 1 + Task 2, whole-integer criteria 1-9, official IELTS Writing round-down math).
 */

const { gradeWritingSubmission } = require('../api/_lib/writingGrader');

const C18_T1_PROMPT =
  "The graph below gives information about the percentage of the population in four Asian countries living in cities from 1970 to 2020, with predictions for 2030 and 2040.";
const C18_T2_PROMPT =
  "The most important aim of science should be to improve people's lives. To what extent do you agree or disagree with this statement?";
const C19_T1_T2_PROMPT =
  "Some people think that competition at work, at school and in daily life is a good thing. Others believe that we should try to cooperate more, rather than competing against each other. Discuss both these views and give your own opinion.";

const CASES = [
  // ======================== TASK 1 BENCHMARKS ========================
  {
    name: 'T1-01 | Strong Band 7.5–8.5 Academic Report (C18 T1, dual tense, parenthetical however)',
    task: 'task1',
    testId: '1',
    prompt: C18_T1_PROMPT,
    expectBand: [7.5, 8.5],
    assert: (r) => {
      const hasFalseSplice = r.notes.grammaticalRange.some(n => /however/i.test(n) && /semicolon/i.test(n));
      if (hasFalseSplice) return 'False-positive comma splice on parenthetical ", however,"';
      return null;
    },
    text: `The line graph compares urbanisation rates across Malaysia, the Philippines, Indonesia and Thailand over a seventy-year timeframe beginning in 1970, incorporating projections for 2030 and 2040.

Overall, every nation examined is projected to become markedly more urbanised by the end of the timeframe. Malaysia and Indonesia experience the most pronounced expansion, whereas Thailand consistently records the smallest share of city dwellers throughout almost the entire span.

In 1970, approximately 31% of residents in the Philippines resided in urban areas, marginally ahead of Malaysia at 30%. Both Thailand and Indonesia began substantially lower, standing at roughly 19% and 14% respectively. Over the subsequent five decades, Malaysia surged dramatically, reaching nearly 75% in 2020. The Philippines, however, followed a more erratic trajectory, climbing sharply to almost 50% in 1990 before dipping briefly and stabilising around 47% by 2020. Indonesia rose steadily to surpass Thailand in 2000 and the Philippines shortly thereafter, attaining approximately 55% in 2020.

Looking ahead, urban residency is anticipated to accelerate further across all four nations. Malaysia is predicted to remain the leading country, climbing to roughly 83% by 2040. Similarly, Indonesia is expected to approach 62%, while the Philippines and Thailand are forecast to reach around 55% and 46% respectively, narrowing the gap slightly yet preserving the established ranking.`,
  },
  {
    name: 'T1-02 | Solid Band 6.5–7.5 Academic Report (C18 T1)',
    task: 'task1',
    testId: '1',
    prompt: C18_T1_PROMPT,
    expectBand: [6.5, 7.5],
    text: `The chart illustrates the proportion of inhabitants residing in urban areas in four Asian nations—Philippines, Malaysia, Thailand, and Indonesia—between 1970 and 2020, along with forecasts up to 2040.

Overall, urbanisation increased in all four countries during the historical period and is forecast to continue rising. Malaysia had the highest urban share for most of the timeframe, while Thailand generally remained the lowest.

In 1970, Malaysia and the Philippines started at very similar proportions, at roughly 30% and 31%. Meanwhile, Indonesia had the smallest proportion at about 14%, compared to 19% in Thailand. By 2000, Malaysia rose considerably to around 60%, whereas Indonesia climbed steadily to nearly 42%. Thailand grew more gradually, reaching roughly 30% in 2000 and 32% in 2020. The Philippines increased to nearly 49% in 1990 before fluctuating slightly down to about 47% in 2020.

Between 2020 and 2040, all four nations are expected to experience continued urban growth. Malaysia will likely reach approximately 83% by 2040, and Indonesia is predicted to hit around 62%. By contrast, Thailand is projected to reach roughly 46%, remaining below the Philippines at about 55%.`,
  },
  {
    name: 'T1-03 | Missing Overview (Hard Cap TA <= 5)',
    task: 'task1',
    testId: '1',
    prompt: C18_T1_PROMPT,
    expectBand: [4.5, 6.5],
    assert: (r) => (r.criteria.taskAchievement <= 5 ? null : `Expected TA <= 5, got ${r.criteria.taskAchievement}`),
    text: `The line graph presents proportions of residents living in urban areas in Malaysia, the Philippines, Thailand and Indonesia from 1970 to 2020, including estimates for 2030 and 2040.

In 1970, Malaysia stood at 30% and the Philippines stood at 31%. Indonesia began at 14%, while Thailand started at 19%. By 1990, the Philippines rose to 49%, and Malaysia reached 50%. Indonesia grew to 30% in the same year, whereas Thailand moved modestly to 28%.

By 2020, Malaysia reached approximately 75%, Indonesia climbed to 55%, the Philippines was at 47%, and Thailand was at 32%. These trends occurred across five decades of steady demographic shift in Southeast Asia.

In 2030 and 2040, Malaysia is projected to rise to 79% and 83%. Indonesia is expected to grow to 58% and 62%. Meanwhile, the Philippines will climb to 51% and 55%, while Thailand is estimated to move from 38% to 46% by the final year.`,
  },
  {
    name: 'T1-04 | Personal Opinion & Speculation in Task 1 (Hard Cap TA <= 6)',
    task: 'task1',
    testId: '1',
    prompt: C18_T1_PROMPT,
    expectBand: [4.5, 6.5],
    assert: (r) => (r.criteria.taskAchievement <= 6 ? null : `Expected TA <= 6, got ${r.criteria.taskAchievement}`),
    text: `The line graph compares urban residence rates in Malaysia, the Philippines, Thailand and Indonesia from 1970 to 2020, with forecasts for 2030 and 2040.

Overall, city residency rose across every nation and will continue growing. In my opinion, this is a bad thing because cities get crowded and governments should invest more in rural farming.

In 1970, Malaysia began at 30% and the Philippines started at 31%, while Thailand recorded 19% and Indonesia stood at 14%. By 2020, Malaysia surged to 75%, probably because people prefer better city jobs and modern hospitals. Indonesia reached 55%, the Philippines hit 47%, and Thailand climbed to 32%.

Looking forward to 2040, Malaysia is projected to reach 83%, Indonesia 62%, the Philippines 55%, and Thailand 46%. I believe authorities must build cleaner transit systems to handle all these new city dwellers.`,
  },
  {
    name: 'T1-05 | Out-of-Range Fabricated Figures (Hard Cap TA <= 5)',
    task: 'task1',
    testId: '1',
    prompt: C18_T1_PROMPT,
    expectBand: [4.0, 6.5],
    assert: (r) => (r.criteria.taskAchievement <= 5 ? null : `Expected TA <= 5, got ${r.criteria.taskAchievement}`),
    text: `The chart shows urban population percentages in Malaysia, the Philippines, Thailand and Indonesia between 1970 and 2020, plus predictions for 2030 and 2040.

Overall, all four countries grew sharply during this period, with Malaysia consistently highest and Thailand lowest.

In 1970, Malaysia stood at 30% and the Philippines at 31%, while Indonesia started at 2% and Thailand at 19%. By 2020, Malaysia surged to 98% and Indonesia reached 96%, while the Philippines hit 47% and Thailand stood at 32%.

By 2040, Malaysia is projected to reach 99%, Indonesia 62%, and Thailand 46%. Some forecasts also suggest growth will continue into 2085.`,
  },
  {
    name: 'T1-06 | Under-Length Task 1 (~98 words, Hard Cap TA <= 5, Band <= 5.0)',
    task: 'task1',
    testId: '1',
    prompt: C18_T1_PROMPT,
    expectBand: [3.0, 5.0],
    assert: (r) => (r.criteria.taskAchievement <= 5 && r.band <= 5.0 ? null : `Expected TA<=5 & band<=5.0, got TA=${r.criteria.taskAchievement}, band=${r.band}`),
    text: `The chart illustrates city population shares in Malaysia, the Philippines, Thailand and Indonesia from 1970 to 2040.

Overall, urbanisation climbs across all four nations, with Malaysia leading throughout.

In 1970, Malaysia and the Philippines started near 30%, while Thailand was 19% and Indonesia was 14%. By 2020, Malaysia rose to 75%, Indonesia hit 55%, the Philippines was 47%, and Thailand reached 32%.

By 2040, Malaysia is forecast to hit 83%, compared to 62% in Indonesia, 55% in the Philippines, and 46% in Thailand.`,
  },
  {
    name: 'T1-07 | Bullet-Point Note-Form Task 1 (Hard Cap TA <= 5, CC <= 5)',
    task: 'task1',
    testId: '1',
    prompt: C18_T1_PROMPT,
    expectBand: [3.5, 6.0],
    assert: (r) => (r.criteria.taskAchievement <= 5 && r.criteria.coherenceCohesion <= 5 ? null : `Expected TA<=5 & CC<=5, got TA=${r.criteria.taskAchievement}, CC=${r.criteria.coherenceCohesion}`),
    text: `The line graph outlines urban living rates in Malaysia, the Philippines, Thailand and Indonesia from 1970 to 2040.

Overall, every country climbs substantially over the timeframe, with Malaysia having the highest proportion.

- Malaysia started at 30% in 1970 and grew rapidly to 75% in 2020, reaching 83% in 2040.
- The Philippines started at 31% in 1970, rose to 49% in 1990, dipped to 47% in 2020, and is forecast to reach 55%.
- Indonesia climbed sharply from 14% in 1970 to 55% in 2020, projected to hit 62% by 2040.
- Thailand began at 19% in 1970, moved slowly to 32% in 2020, and is forecast to reach 46% in 2040.`,
  },

  // ======================== TASK 2 BENCHMARKS ========================
  {
    name: 'T2-01 | Strong Band 7.5–8.5 Opinion Essay (C18 T1, inversion, rich lexis, referencing)',
    task: 'task2',
    testId: '1',
    prompt: C18_T2_PROMPT,
    expectBand: [7.5, 8.5],
    text: `Whether scientific inquiry should prioritise tangible human welfare above pure discovery has long been debated. I strongly agree that enhancing human wellbeing ought to be the central objective of research, although exploratory studies still merit sustained funding because they frequently yield practical breakthroughs unexpectedly.

Public investment in laboratories and universities relies primarily on taxpayer contributions; consequently, research agendas carry an ethical obligation to address urgent societal challenges. Medical innovations such as vaccines, antibiotics, and diagnostic imaging have eradicated lethal diseases and dramatically extended global longevity. Likewise, agricultural engineering and clean-energy technologies directly mitigate malnutrition and climate instability. When finite budgets are allocated strategically toward these pressing problems, entire populations gain measurable resilience against poverty, illness, and ecological disruption. Not only do such advances alleviate immediate suffering, but they also strengthen economic stability across developing regions.

Nevertheless, restricting scientists exclusively to short-term utilitarian goals would prove shortsighted. History demonstrates that theoretical exploration—pursued initially out of intellectual curiosity—often underpins transformative inventions decades later. Quantum mechanics, for example, appeared wholly abstract in the early twentieth century, yet without it modern semiconductors, lasers, and medical scanners could never have emerged. The former enables the latter, suggesting that fundamental research and applied welfare are complementary rather than mutually exclusive. Provided that governments balance urgent applied projects with modest grants for basic inquiry, society benefits from both immediate relief and long-term ingenuity.

In conclusion, improving human living standards should undoubtedly serve as the overarching purpose of science. While pure theoretical investigation deserves continued support for the unforeseen innovations it unlocks, ultimate funding priorities must remain anchored in solving real-world difficulties and safeguarding collective wellbeing.`,
  },
  {
    name: 'T2-02 | Solid Band 6.5–7.5 Discuss Both Views + Opinion (C19 T1)',
    task: 'task2',
    testId: '5',
    prompt: C19_T1_T2_PROMPT,
    expectBand: [6.5, 7.5],
    text: `There is ongoing debate over whether society functions better when individuals compete against one another or when they focus on teamwork. While healthy rivalry can stimulate ambition and higher standards, I believe that cooperation brings broader and more sustainable benefits in education, employment, and everyday communities.

Advocates of competition argue that striving to outperform others encourages innovation and personal effort. In workplaces, performance-based rewards often push employees and enterprises to develop superior products at lower prices, benefiting consumers. Similarly, competitive exams and sports in schools motivate students to stay disciplined, discover their strengths, and build resilience under pressure. Without any element of rivalry, some individuals might become complacent and settle for mediocre outcomes instead of realising their full potential.

On the other hand, supporters of collaboration point out that complex modern challenges cannot be solved alone. In corporate environments, diverse teams that share knowledge freely tend to make fewer costly errors and sustain higher morale than cut-throat departments. Within classrooms, group projects teach young people empathy, listening skills, and shared accountability, whereas excessive academic rivalry can trigger severe anxiety and isolation. On a global scale, issues such as climate change, public health crises, and scientific advancement require countries to coordinate policies rather than undermine each other for narrow advantage.

In conclusion, although a moderate degree of competition can inspire determination and excellence, excessive rivalry often creates unnecessary stress and division. Therefore, I firmly maintain that schools, employers, and citizens should prioritise cooperative approaches while reserving healthy competition for constructive contexts.`,
  },
  {
    name: 'T2-03 | Mid Band 5.5–6.5 Cliché-Heavy Essay (C18 T1)',
    task: 'task2',
    testId: '1',
    prompt: C18_T2_PROMPT,
    expectBand: [5.5, 6.5],
    text: `In today's fast-paced world, science plays a very important role in our daily lives. Every coin has two sides, and this is a hotly debated issue. I agree that the main goal of science should be making human life better.

First of all, science helps people live longer and healthier. For example, doctors use new medicines and machines to cure bad diseases. According to a recent study, 80% of people believe modern healthcare is better than before. Also, technology like cars, phones, and the internet makes life very easy and comfortable for everyone. In a nutshell, these things solve many big problems in society.

On the other hand, some scientists spend lots of money on space travel or studying old rocks. I think this is not always helpful when poor people do not have clean water or enough food. However, maybe some space ideas can help us later, like satellites for weather forecasts and GPS maps. So governments can still give a small amount of money to that kind of work.

Last but not least, science should also protect the environment because pollution and global warming are getting worse every year. New solar panels and electric cars can reduce smoke and keep the air clean for future generations.

In conclusion, improving human life is definitely a good and important purpose for science. Governments should give most of their money to medicine, food, and clean energy rather than less useful topics.`,
  },
  {
    name: 'T2-04 | Weak Band 4.0–5.5 Grammar/Spelling Heavy Essay (Hard Cap GRA <= 5)',
    task: 'task2',
    testId: '1',
    prompt: C18_T2_PROMPT,
    expectBand: [3.5, 5.5],
    assert: (r) => (r.criteria.grammaticalRange <= 5 ? null : `Expected GRA <= 5, got ${r.criteria.grammaticalRange}`),
    text: `Many people is thinking that science is a important thing for our life. I am agree with this idea because science give us alot of equipments and informations that help us every day. In my opinion, I think we must discuss about how science make life more better.

Firstly, peoples need good health. There is many sickness in the world and scientifical doctors must find medicine. However, the number of students are going to study biology is growing, which help hospital get more staffs. Despite of high cost, goverment should spend money on medical researches because everyone are wanting to live long. If scientists doesn't do this work, less people will survive when big disease come.

Secondly, modern tecnology help student get good educations. A number of school is using computers and internet so childern can finish their homeworks fast. Also, amount of people who use mobile phone has rise a lot. People can able to talk with family easy and return back to work quick. Reason is because machine save time and reduce hard labour.

In conclusion, i think science should always help human first. It can solve much problems like hunger and pollution, and goverment must emphasise on practical project rather than wasting money on useless space rock. This will help society cope up with future challenge and live happy.`,
  },
  {
    name: 'T2-05 | Mechanical Front-Loaded Linker Spam (Hard Cap CC <= 6)',
    task: 'task2',
    testId: '1',
    prompt: C18_T2_PROMPT,
    expectBand: [5.0, 7.0],
    assert: (r) => (r.criteria.coherenceCohesion <= 6 ? null : `Expected CC <= 6, got ${r.criteria.coherenceCohesion}`),
    text: `Firstly, scientific advancement has transformed human civilisation over recent centuries. However, scholars debate whether practical welfare must dominate research funding. Therefore, I firmly believe enhancing human life should remain the chief objective.

Secondly, medical discovery prevents premature mortality worldwide. Moreover, modern vaccines eliminate infectious epidemics efficiently. Furthermore, diagnostic scanners detect illnesses earlier than before. In addition, clean-water systems protect vulnerable communities. Consequently, public health metrics improve dramatically across nations. For example, global life expectancy climbed sharply during the twentieth century.

Nevertheless, theoretical exploration also generates unexpected value. On the other hand, pure mathematics initially appears disconnected from daily needs. However, abstract theories frequently enable practical engineering later. Additionally, quantum physics eventually produced reliable computing hardware. Thus, eliminating basic inquiry completely would be unwise.

In conclusion, practical human welfare ought to direct the majority of research budgets. Overall, balanced policies should prioritise medicine and sustainability while preserving modest grants for curiosity-driven discovery.`,
  },
  {
    name: 'T2-06 | Single Wall-of-Text Paragraph (Hard Cap CC <= 4)',
    task: 'task2',
    testId: '1',
    prompt: C18_T2_PROMPT,
    expectBand: [4.0, 6.5],
    assert: (r) => (r.criteria.coherenceCohesion <= 4 ? null : `Expected CC <= 4, got ${r.criteria.coherenceCohesion}`),
    text: `Science plays a major role in modern society, and I strongly agree that improving people's lives should be its primary aim. Public research funding comes from taxpayers, so governments have a clear responsibility to prioritise practical outcomes such as vaccines, clean drinking water, sustainable agriculture, and renewable energy. When laboratories concentrate on real-world problems, millions of families experience better health, lower mortality rates, and greater financial security. For example, the rapid creation of effective antibiotics and diagnostic scanners saved countless lives throughout the past century. Although some argue that curiosity-driven theoretical research into deep space or abstract physics deserves equal funding, these pursuits should receive a smaller share when urgent challenges like climate change and poverty remain unresolved. Basic science is still valuable because unexpected discoveries sometimes turn into practical inventions decades later, such as satellite communications or medical lasers. Nevertheless, setting human welfare as the central compass ensures that finite resources and talented researchers work toward meaningful improvements rather than purely academic prestige. In conclusion, while exploratory projects should not disappear completely, raising living standards and relieving suffering must clearly remain the foremost objective of scientific endeavour across the globe.`,
  },
  {
    name: 'T2-07 | Stance Contradiction Intro vs Conclusion (Hard Cap TR <= 5)',
    task: 'task2',
    testId: '1',
    prompt: C18_T2_PROMPT,
    expectBand: [4.5, 6.5],
    assert: (r) => (r.criteria.taskAchievement <= 5 ? null : `Expected TR <= 5, got ${r.criteria.taskAchievement}`),
    text: `Scientific discovery has shaped nearly every aspect of contemporary life. I strongly agree that the single most important aim of science should be to improve human living standards and solve practical difficulties.

Supporting practical research directly addresses urgent problems like disease, hunger, and climate change. Public taxes finance universities and medical institutes, so citizens naturally expect measurable improvements in healthcare and infrastructure. For instance, clean energy technology lowers air pollution and protects vulnerable communities from extreme weather.

Meanwhile, exploratory studies into astronomy, paleontology, and pure physics expand collective knowledge even without immediate commercial utility. Historically, several abstract findings later inspired unexpected technologies such as semiconductors, fibre optics, and medical imaging equipment that reshaped entire industries.

In conclusion, I completely disagree with the idea that science should mainly aim to improve people's lives. Researchers should focus primarily on abstract theory rather than practical human welfare.`,
  },
  {
    name: 'T2-08 | Mixed UK/US Spelling Detection Check',
    task: 'task2',
    testId: '1',
    prompt: C18_T2_PROMPT,
    expectBand: [6.0, 8.0],
    assert: (r) => (r.stats.hasMixedSpelling ? null : 'Expected hasMixedSpelling === true'),
    text: `Public debate continues over how governments should prioritize scientific budgets and allocate finite public resources. I strongly agree that improving human wellbeing should guide research investment, because modern societies face pressing ecological, economic, and medical challenges that demand practical solutions.

When universities analyse disease outbreaks and organise coordinated vaccine programmes, preventable mortality drops substantially across vulnerable regions. For example, clean-water engineering, drought-resistant crops, and sustainable agriculture have lifted millions out of severe hardship while protecting local ecosystems from long-term degradation. Because taxpayer revenue funds the vast majority of public laboratories, citizens rightly expect measurable returns in healthcare, sanitation, and clean energy. Such initiatives demonstrate why funding agencies should emphasize tangible welfare outcomes whenever setting national priorities.

At the same time, exploratory science cannot be dismissed entirely. Researchers who examine theoretical physics, cellular biology, or distant galaxies may eventually recognize patterns that unlock transformative technologies decades later. For instance, early investigations into electromagnetism and quantum theory appeared wholly abstract at the time, yet they later made reliable telecommunications, medical scanners, and modern computing possible. Because global progress relies on both immediate relief and long-term curiosity, funding committees should balance urgent applied projects with modest, predictable grants for pure inquiry.

In conclusion, enhancing human welfare must remain the central mission of science, provided policymakers preserve enough flexibility for imaginative theoretical work that benefits future generations and keeps human knowledge expanding responsibly.`,
  },
  {
    name: 'T2-09 | Off-Topic Essay (Hard Cap Band <= 3.5)',
    task: 'task2',
    testId: '1',
    prompt: C18_T2_PROMPT,
    expectBand: [1.5, 3.5],
    text: `Cooking homemade pasta requires patience, fresh eggs, and properly milled flour. I strongly agree that traditional Italian cuisine tastes far better when prepared manually in a warm kitchen rather than bought inside sealed plastic supermarket packets.

First, kneading dough for ten minutes creates an elastic texture that absorbs rich tomato sauce effortlessly. For example, simmering garlic, ripe tomatoes, and fresh basil leaves with olive oil produces an authentic flavour loved by families every Sunday evening.

Second, baking sourdough bread at home fills the dining room with a comforting aroma. Although supermarket loaves are cheaper and faster to purchase, artisanal loaves offer crisp crusts and deeper savoury notes that elevate simple meals.

In conclusion, preparing classic recipes from scratch brings joy, cultural tradition, and unforgettable flavours to the dinner table.`,
  },
  {
    name: 'T2-10 | Gibberish Input (Exact Band 1.0, All Criteria 1)',
    task: 'task2',
    testId: '1',
    prompt: C18_T2_PROMPT,
    expectBand: [1.0, 1.0],
    assert: (r) => {
      const vals = Object.values(r.criteria);
      return vals.every(v => v === 1) ? null : `Expected all criteria=1, got ${JSON.stringify(r.criteria)}`;
    },
    text: `asdfqwer zxcvpoiuy lkjhgmnbv qazwsxedcrfvtgb yhnujmikolp brrttt plmkoijnuhb vgycfxdrszawq xkzjqwerty plmokn ijbuhvygctfxrdzsewaq mnbvcxz lkjhgfdsa poiuytrewq.`,
  },
];

let passed = 0;
let failed = 0;

console.log('======================================================================');
console.log('🧪 ViATestPrep Academic IELTS Writing Grader — Calibration Benchmark');
console.log('   (Whole-integer criteria 1–9 | Official round-DOWN 0.5 task bands)');
console.log('======================================================================\n');

for (const c of CASES) {
  const res = c.task === 'task1'
    ? gradeWritingSubmission(c.text, '', { testId: c.testId, task1Prompt: c.prompt })
    : gradeWritingSubmission('', c.text, { testId: c.testId, task2Prompt: c.prompt });

  const r = c.task === 'task1' ? res.task1 : res.task2;
  const cr = r.criteria;
  const errors = [];

  // Assert ALL 4 criteria are strict whole integers 1..9
  for (const [k, v] of Object.entries(cr)) {
    if (!Number.isInteger(v) || v < 1 || v > 9) {
      errors.push(`Criterion ${k}=${v} is NOT a whole integer 1–9`);
    }
  }

  // Assert band is in expected calibrated range
  const [minB, maxB] = c.expectBand;
  if (r.band < minB || r.band > maxB) {
    errors.push(`Band ${r.band.toFixed(1)} outside expected [${minB.toFixed(1)}–${maxB.toFixed(1)}]`);
  }

  // Custom strictness cap check
  if (c.assert) {
    const customErr = c.assert(r);
    if (customErr) errors.push(customErr);
  }

  const badge = errors.length === 0 ? '✅ PASS' : '❌ FAIL';
  console.log(
    `${badge} | Band ${r.band.toFixed(1)} (exp ${minB.toFixed(1)}–${maxB.toFixed(1)}) | ` +
    `TA:${cr.taskAchievement} CC:${cr.coherenceCohesion} LR:${cr.lexicalResource} GRA:${cr.grammaticalRange} | ` +
    `${c.name}`
  );
  if (r.capsTriggered && r.capsTriggered.length > 0 && errors.length > 0) {
    console.log(`       Caps: ${r.capsTriggered.join(' | ')}`);
  }
  if (errors.length > 0) {
    errors.forEach(e => console.log(`       ↳ ${e}`));
    failed++;
  } else {
    passed++;
  }
}

// Cross-task weighted formula check (official round-DOWN: (T1 + 2*T2)/3)
const full = gradeWritingSubmission(CASES[0].text, CASES[7].text, {
  testId: '1',
  task1Prompt: C18_T1_PROMPT,
  task2Prompt: C18_T2_PROMPT,
});
const expectedOverall = Math.min(8.5, Math.floor(((full.task1.band + full.task2.band * 2) / 3) * 2 + 1e-9) / 2);
if (full.overallBand === expectedOverall) {
  console.log(`\n✅ PASS | Overall weighted formula: T1(${full.task1.band.toFixed(1)}) + 2×T2(${full.task2.band.toFixed(1)}) → ${full.overallBand.toFixed(1)} (round-DOWN verified)`);
  passed++;
} else {
  console.log(`\n❌ FAIL | Overall weighted formula mismatch: got ${full.overallBand}, expected ${expectedOverall}`);
  failed++;
}

// Duplicate cross-task check
const dup = gradeWritingSubmission(CASES[7].text, CASES[7].text, {
  testId: '1',
  task1Prompt: C18_T1_PROMPT,
  task2Prompt: C18_T2_PROMPT,
});
const dupInts = Object.values(dup.task1.criteria).every(v => Number.isInteger(v));
if (dup.task1.band <= 2.0 && dupInts) {
  console.log(`✅ PASS | Duplicate cross-task paste caught: T1 capped at ${dup.task1.band.toFixed(1)} (all integer criteria)`);
  passed++;
} else {
  console.log(`❌ FAIL | Duplicate cross-task paste check failed: band=${dup.task1.band}, criteria=${JSON.stringify(dup.task1.criteria)}`);
  failed++;
}

console.log('\n----------------------------------------------------------------------');
console.log(`Calibration Summary: ${passed}/${passed + failed} passed, ${failed} failed`);
console.log('----------------------------------------------------------------------');
process.exit(failed > 0 ? 1 : 0);
