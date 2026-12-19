/**
 * ViATestPrep — Expanded Original PTE Academic & Core Practice Question Bank
 * All passages, prompts, transcripts, charts, tables, diagrams, and answers are
 * originally authored to match Pearson PTE Academic / Core formats, timing,
 * word-count Form rules, and scoring logic.
 *
 * Total coverage: all 23 task types across Reading (5), Listening (8),
 * Writing (3), and Speaking (7) — with difficulty tiers, topic labels,
 * strategy hints, distractor classifications, phrasing guides, and outlines.
 */
(function () {
  'use strict';

  window.PTE_PRACTICE_DATA = {
    reading: {
      rwfib: [
        {
          id: 'rwfib-1',
          title: 'Urban Heat Islands',
          difficulty: 'Core',
          topic: 'Environment',
          tip: 'Scan the word immediately before each blank to predict the exact part of speech (adjective, verb, or adverb) before opening the dropdown.',
          parts: [
            'Rapid urbanisation has transformed the physical ',
            { id: 0, pos: 'noun', options: ['landscape', 'altitude', 'moisture', 'horizon'], answer: 'landscape', explain: '"Physical landscape" is a standard academic collocation describing land surfaces reshaped by cities.' },
            ' of major metropolitan regions, replacing vegetation with concrete and asphalt. Because these artificial materials ',
            { id: 1, pos: 'verb', options: ['absorb', 'reject', 'dissolve', 'evaporate'], answer: 'absorb', explain: 'Dark surfaces take in (absorb) solar radiation and release it slowly as heat.' },
            ' far more solar radiation than natural soil, city centres frequently remain several degrees warmer than surrounding rural districts. Researchers refer to this phenomenon as the urban heat island effect. To ',
            { id: 2, pos: 'verb', options: ['mitigate', 'provoke', 'postpone', 'imitate'], answer: 'mitigate', explain: '"Mitigate" collocates with negative effects or risks, meaning to make them less severe.' },
            ' rising temperatures, planners are expanding tree canopies and installing reflective roofing materials. Early evidence suggests that such interventions can ',
            { id: 3, pos: 'adverb', options: ['significantly', 'loosely', 'accidentally', 'barely'], answer: 'significantly', explain: 'An adverb of degree modifying "reduce"; the passage frames the interventions positively.' },
            ' reduce summer cooling costs while improving air quality.'
          ]
        },
        {
          id: 'rwfib-2',
          title: 'Sleep and Memory Consolidation',
          difficulty: 'Core',
          topic: 'Neuroscience',
          tip: 'Notice contrast signals like "fragile" vs the blank, and parallel positive verbs after "In addition to strengthening".',
          parts: [
            'Neuroscientists have long recognised that sleep plays a ',
            { id: 0, pos: 'adjective', options: ['crucial', 'fragile', 'temporary', 'random'], answer: 'crucial', explain: '"Plays a crucial role" is a high-frequency academic collocation.' },
            ' role in consolidating newly acquired knowledge. During deep slow-wave sleep, the brain replays recent experiences, gradually transferring fragile impressions from short-term storage into more ',
            { id: 1, pos: 'adjective', options: ['permanent', 'crowded', 'distant', 'casual'], answer: 'permanent', explain: 'Contrasts directly with "fragile impressions" and "short-term storage".' },
            ' neural networks. Consequently, students who stay awake all night studying often ',
            { id: 2, pos: 'verb', options: ['perform', 'behave', 'recover', 'travel'], answer: 'perform', explain: '"Perform poorly / worse" is the exact verb collocation for exam or task results.' },
            ' worse on examinations than peers who rest adequately. In addition to strengthening factual recall, uninterrupted sleep appears to ',
            { id: 3, pos: 'verb', options: ['enhance', 'prevent', 'delay', 'confuse'], answer: 'enhance', explain: 'Matches the parallel positive tone ("In addition to strengthening…").' },
            ' creative problem-solving by helping the mind connect seemingly unrelated concepts.'
          ]
        },
        {
          id: 'rwfib-3',
          title: 'Digital Archives in Historical Research',
          difficulty: 'Standard',
          topic: 'History',
          tip: 'Watch for formal register: academic passages prefer precise verbs like "entail" over casual alternatives.',
          parts: [
            'The digitisation of rare manuscripts has ',
            { id: 0, pos: 'past participle', options: ['revolutionised', 'restricted', 'abandoned', 'delayed'], answer: 'revolutionised', explain: 'Fits the positive, transformative impact described in the next sentence.' },
            ' how historians conduct primary research. Documents that once required expensive international travel can now be examined within seconds from a university library. Nevertheless, archivists caution that digital collections ',
            { id: 1, pos: 'verb', options: ['entail', 'escape', 'remove', 'ignore'], answer: 'entail', explain: '"Entail" means to involve or carry as a necessary consequence — ideal formal register with "challenges".' },
            ' distinct long-term challenges. File formats become obsolete, storage media degrade, and institutions must allocate consistent ',
            { id: 2, pos: 'noun', options: ['funding', 'weather', 'luggage', 'fiction'], answer: 'funding', explain: '"Allocate funding" is the standard collocation for ongoing institutional budgets.' },
            ' to migrate records onto modern platforms. Without careful preservation strategies, scholars risk losing ',
            { id: 3, pos: 'adjective', options: ['valuable', 'identical', 'excessive', 'noisy'], answer: 'valuable', explain: 'Positive adjective matching the importance of fragile cultural records.' },
            ' cultural evidence that survived on paper for centuries.'
          ]
        },
        {
          id: 'rwfib-4',
          title: 'Seagrass Meadows as Carbon Sinks',
          difficulty: 'Standard',
          topic: 'Marine Biology',
          tip: 'Pay attention to fixed prepositions and passive-voice verbs describing natural storage processes.',
          parts: [
            'Although tropical rainforests receive most public attention for regulating the atmosphere, coastal seagrass meadows ',
            { id: 0, pos: 'verb', options: ['capture', 'reject', 'manufacture', 'interrupt'], answer: 'capture', explain: 'Scientific collocation: ecosystems "capture carbon" from seawater and air.' },
            ' carbon far more rapidly per square metre. Dense underwater roots trap organic sediment on the seabed, keeping it locked away for millennia provided the habitat remains ',
            { id: 1, pos: 'adjective', options: ['undisturbed', 'synthetic', 'transparent', 'profitable'], answer: 'undisturbed', explain: 'Carbon stays buried only if boats, dredging, or pollution do not disturb the seabed.' },
            '. Unfortunately, coastal dredging and agricultural runoff have caused severe ',
            { id: 2, pos: 'noun', options: ['losses', 'surpluses', 'inventions', 'guarantees'], answer: 'losses', explain: 'Matches the negative causes ("dredging and runoff") and "severe".' },
            ' in seagrass coverage worldwide. Conservation biologists now argue that restoring these overlooked marine ecosystems offers a dual ',
            { id: 3, pos: 'noun', options: ['benefit', 'obstacle', 'penalty', 'symptom'], answer: 'benefit', explain: 'Introduces two positive outcomes listed after the colon/clause: climate mitigation and fish nurseries.' },
            ': slowing climate change while sheltering juvenile fish species vital to coastal livelihoods.'
          ]
        },
        {
          id: 'rwfib-5',
          title: 'Citizen Science and Biodiversity Monitoring',
          difficulty: 'Challenge',
          topic: 'Ecology',
          tip: 'Check subject-verb logic and distinguish near-synonyms by academic tone ("verify" vs "guess").',
          parts: [
            'Professional ecologists rarely have the budget or personnel to survey vast continents continuously. Increasingly, universities invite trained volunteers to photograph migrating birds, blooming flora, and rare insects, thereby generating datasets of remarkable ',
            { id: 0, pos: 'noun', options: ['scale', 'temper', 'luxury', 'friction'], answer: 'scale', explain: '"Datasets of remarkable scale" describes size/coverage across continents.' },
            '. Critics initially questioned whether observations submitted by amateurs would prove sufficiently ',
            { id: 1, pos: 'adjective', options: ['reliable', 'decorative', 'hostile', 'identical'], answer: 'reliable', explain: 'Quality concern about citizen data before automated checks and expert review.' },
            ' for peer-reviewed journals. To resolve that concern, modern platforms pair smartphone timestamps and GPS coordinates with automated species-recognition prompts, allowing specialists to ',
            { id: 2, pos: 'verb', options: ['verify', 'conceal', 'exaggerate', 'abandon'], answer: 'verify', explain: 'Experts confirm (verify) uncertain sightings before adding them to research records.' },
            ' unusual records rapidly. Consequently, citizen science has ',
            { id: 3, pos: 'past participle', options: ['accelerated', 'halted', 'reversed', 'forgotten'], answer: 'accelerated', explain: 'Positive outcome: faster detection of shifting habitats and invasive species.' },
            ' the early detection of invasive pests and shifting migration routes.'
          ]
        },
        {
          id: 'rwfib-6',
          title: 'Cognitive Load in Digital Learning',
          difficulty: 'Challenge',
          topic: 'Education',
          tip: 'Focus on causal chains ("because", "when", "consequently") to keep polarity consistent across every clause.',
          parts: [
            'Multimedia lectures combining spoken explanations with crisp diagrams often improve student comprehension. However, cognitive psychologists warn that packing slides with decorative animations and dense paragraphs places ',
            { id: 0, pos: 'adjective', options: ['excessive', 'minimal', 'musical', 'accidental'], answer: 'excessive', explain: 'Follows "However" warning of overload in working memory.' },
            ' strain on working memory. Because learners can process only a limited stream of verbal and visual information ',
            { id: 1, pos: 'adverb', options: ['simultaneously', 'politely', 'centrally', 'rarely'], answer: 'simultaneously', explain: 'Describes processing two channels (verbal + visual) at the same time.' },
            ', clutter forces them to expend effort filtering out irrelevant distractions rather than mastering core ideas. Well-designed courses therefore strip away unnecessary ornament and ',
            { id: 2, pos: 'verb', options: ['segment', 'obscure', 'multiply', 'postpone'], answer: 'segment', explain: 'Breaking lessons into short chunks ("segment complex topics") reduces overload.' },
            ' complex topics into concise, logically ordered modules that allow learners to pause and consolidate each concept.'
          ]
        }
      ],
      mcqm: [
        {
          id: 'mcqm-1',
          title: 'Community Solar Initiatives',
          difficulty: 'Core',
          topic: 'Energy Policy',
          tip: 'Apply the 80% confidence rule: every wrong click cancels a right click (minimum 0 per item).',
          passage: 'Over the past decade, community solar programmes have gained traction among urban renters and residents whose rooftops cannot support private panels. Subscribers purchase or lease a share of an off-site solar array and receive credits directly on their monthly electricity bills. While upfront installation costs are handled collectively by a developer or cooperative, participants still face variable energy credits depending on seasonal sunlight. Supporters argue that these schemes widen access to renewable energy without requiring home ownership, though critics note that poorly regulated contracts can lock households into long-term fees that exceed modest utility savings.',
          question: 'Which of the following statements are supported by the passage? (Choose all that apply)',
          options: [
            { id: 'A', tag: 'Supported', text: 'Community solar allows people who do not own homes to benefit from solar energy.', correct: true, explain: 'Directly stated: "widen access to renewable energy without requiring home ownership".' },
            { id: 'B', tag: 'Contradicted', text: 'Monthly electricity bill credits always remain fixed throughout the year.', correct: false, explain: 'Contradicted: credits are "variable… depending on seasonal sunlight".' },
            { id: 'C', tag: 'Supported', text: 'Some critics worry that unfavourable contracts may reduce households’ financial benefit.', correct: true, explain: 'Directly stated: "poorly regulated contracts can lock households into long-term fees that exceed modest utility savings".' },
            { id: 'D', tag: 'Contradicted', text: 'Every participant must install solar equipment directly on their own roof.', correct: false, explain: 'Contradicted: arrays are "off-site" and serve residents whose roofs cannot hold panels.' },
            { id: 'E', tag: 'Not in text', text: 'Governments have banned private developers from managing community solar arrays.', correct: false, explain: 'Not mentioned; developers or cooperatives handle installation.' }
          ]
        },
        {
          id: 'mcqm-2',
          title: 'Remote Work and Urban Transport',
          difficulty: 'Standard',
          topic: 'Urban Planning',
          tip: 'Watch out for absolute words like "completely" or "exact same rate" — they usually signal distractors.',
          passage: 'Transit agencies across several European capitals report that hybrid work schedules have flattened the traditional weekday rush hour. Tuesday through Thursday still experience substantial passenger demand, yet Mondays and Fridays frequently operate well below pre-pandemic capacity. Because fixed maintenance and staffing costs do not drop proportionally when ridership falls, several networks have shifted away from peak-only commuter passes toward flexible multi-day bundles. Urban economists observe that while remote work reduces overall traffic emissions, it can simultaneously weaken the financial stability of public transit systems that serve lower-income workers who cannot work from home.',
          question: 'According to the passage, which statements are true? (Choose all that apply)',
          options: [
            { id: 'A', tag: 'Too extreme', text: 'Passenger numbers are now completely uniform from Monday through Friday.', correct: false, explain: 'Contradicted: mid-week days remain busy while Mondays and Fridays are quieter.' },
            { id: 'B', tag: 'Contradicted', text: 'Transit operating costs have fallen at the exact same rate as passenger numbers.', correct: false, explain: 'Contradicted: "fixed maintenance and staffing costs do not drop proportionally".' },
            { id: 'C', tag: 'Supported', text: 'Some networks have introduced more flexible ticket options in response to changing travel habits.', correct: true, explain: 'Directly stated: "shifted away from peak-only commuter passes toward flexible multi-day bundles".' },
            { id: 'D', tag: 'Supported', text: 'Lower ridership from remote workers can indirectly affect the budgets of public transport systems.', correct: true, explain: 'Directly stated: remote work "can simultaneously weaken the financial stability of public transit systems".' },
            { id: 'E', tag: 'Opposite', text: 'Remote work has increased total weekday traffic emissions across Europe.', correct: false, explain: 'Opposite of the text, which notes it "reduces overall traffic emissions".' }
          ]
        },
        {
          id: 'mcqm-3',
          title: 'Mycorrhizal Fungi & Forest Health',
          difficulty: 'Challenge',
          topic: 'Botany',
          tip: 'Verify who does what — distractors often reverse the roles of two entities mentioned in the same sentence.',
          passage: 'Beneath healthy temperate forests lies an intricate web of microscopic fungal filaments known as mycorrhizal networks. These fungi attach directly to tree roots, exchanging soil minerals such as phosphorus for sugars produced during photosynthesis. Field studies suggest that older canopy trees can indirectly nourish shaded saplings through connected fungal threads, although researchers caution that laboratory findings should not be overstated as conscious cooperation. Rather, ecologists view the system as a dynamic biological marketplace shaped by shifting nutrient demand, fungal self-interest, and soil chemistry.',
          question: 'Which statements reflect the author’s claims? (Choose all that apply)',
          options: [
            { id: 'A', tag: 'Supported', text: 'Fungi provide trees with soil nutrients in return for sugars made by photosynthesis.', correct: true, explain: 'Directly stated in the second sentence.' },
            { id: 'B', tag: 'Too extreme', text: 'Most ecologists agree that trees intentionally cooperate like human families.', correct: false, explain: 'Contradicted: researchers caution against overstating this as "conscious cooperation".' },
            { id: 'C', tag: 'Supported', text: 'The nutrient exchange is influenced by changing resource needs and soil conditions.', correct: true, explain: 'Matches "shaped by shifting nutrient demand, fungal self-interest, and soil chemistry".' },
            { id: 'D', tag: 'Contradicted', text: 'Mycorrhizal networks appear only in desert environments lacking tree roots.', correct: false, explain: 'Contradicted: described beneath "healthy temperate forests".' },
            { id: 'E', tag: 'Not in text', text: 'Forestry agencies have begun planting artificial fungal cables to replace natural roots.', correct: false, explain: 'Not mentioned anywhere in the passage.' }
          ]
        },
        {
          id: 'mcqm-4',
          title: 'Minimum Wage & Automation Research',
          difficulty: 'Challenge',
          topic: 'Economics',
          tip: 'Separate correlation from absolutes — notice where the author says "especially" or "does not always".',
          passage: 'When regional governments raise statutory minimum wages, commentators often predict immediate widespread layoffs. Empirical reviews of fast-food and retail sectors paint a far more nuanced picture. Modest wage increases frequently improve staff retention, reducing expensive hiring and training turnover for employers. At the same time, sustained steep increases can accelerate investment in self-checkout kiosks and automated ordering screens, especially for highly repetitive tasks. Economists therefore stress that labour-market effects depend heavily on the size of the adjustment and the local economy’s underlying strength.',
          question: 'Which conclusions are supported by the text? (Choose all that apply)',
          options: [
            { id: 'A', tag: 'Supported', text: 'Higher wages can sometimes lower employer spending on recruiting and training new staff.', correct: true, explain: 'Directly matches "improve staff retention, reducing expensive hiring and training turnover".' },
            { id: 'B', tag: 'Too extreme', text: 'Every minimum-wage increase automatically produces mass unemployment in retail.', correct: false, explain: 'Contradicted: evidence is described as "far more nuanced".' },
            { id: 'C', tag: 'Supported', text: 'Large, prolonged wage rises may encourage firms to automate routine tasks.', correct: true, explain: 'Matches "sustained steep increases can accelerate investment in self-checkout kiosks".' },
            { id: 'D', tag: 'Not in text', text: 'Self-checkout kiosks have been banned by regional governments across the sector.', correct: false, explain: 'Not mentioned in the text.' },
            { id: 'E', tag: 'Opposite', text: 'The economic impact of a wage rise is identical regardless of local conditions.', correct: false, explain: 'Opposite of the closing sentence.' }
          ]
        }
      ],
      rop: [
        {
          id: 'rop-1',
          title: 'Sustainable Urban Infrastructure',
          difficulty: 'Core',
          topic: 'Urban Planning',
          tip: 'Look for "this issue" (points back to problem) and "these green spaces" (points back to parks & vertical gardens).',
          blocks: [
            { id: 'C', text: 'In recent years, the rapid growth of modern cities has created significant environmental challenges.' },
            { id: 'B', text: 'To address this issue, city planners are increasingly focusing on the development of sustainable urban infrastructure.' },
            { id: 'D', text: 'One of the most effective strategies involves incorporating public parks and vertical gardens into commercial projects.' },
            { id: 'A', text: 'Ultimately, these green spaces not only improve the health of citizens, but also foster a strong sense of community cohesion.' }
          ],
          explain: {
            'CB': '"this issue" in B refers back to the "significant environmental challenges" introduced in C.',
            'BD': '"One of the most effective strategies" in D specifies an example of "sustainable urban infrastructure" from B.',
            'DA': '"these green spaces" in A refers directly to "public parks and vertical gardens" from D, and "Ultimately" closes the paragraph.'
          }
        },
        {
          id: 'rop-2',
          title: 'The Shift to Silent Reading',
          difficulty: 'Core',
          topic: 'History',
          tip: 'Trace the timeline: antiquity habit → manuscript cause → medieval innovation → resulting transformation.',
          blocks: [
            { id: 'A', text: 'For much of antiquity, educated readers typically pronounced written texts aloud, even when reading alone.' },
            { id: 'B', text: 'Early manuscripts lacked spaces between words, making visual decoding slow without sounding out syllables.' },
            { id: 'C', text: 'When medieval scribes began inserting consistent word spacing and punctuation, readers could recognise patterns directly with their eyes.' },
            { id: 'D', text: 'This gradual shift toward silent reading transformed libraries from lively vocal halls into quiet spaces of private study.' }
          ],
          explain: {
            'AB': 'B explains why readers in antiquity (introduced in A) needed to read aloud.',
            'BC': 'C introduces the turning point ("word spacing and punctuation") solving the problem described in B.',
            'CD': '"This gradual shift toward silent reading" in D summarises the change caused by C.'
          }
        },
        {
          id: 'rop-3',
          title: 'Preventing Antibiotic Resistance',
          difficulty: 'Standard',
          topic: 'Medicine',
          tip: 'Contrast linkers like "However" flip a positive opening; "therefore" almost always concludes a problem-solution chain.',
          blocks: [
            { id: 'A', text: 'Antibiotics have been among the most transformative medical discoveries of the twentieth century.' },
            { id: 'B', text: 'However, their widespread overuse in both human healthcare and livestock farming has accelerated the evolution of resistant bacteria.' },
            { id: 'C', text: 'Because standard treatments are becoming less effective against these stubborn strains, routine surgeries now carry heightened risks.' },
            { id: 'D', text: 'Public health agencies therefore urge stricter prescribing guidelines alongside renewed investment in alternative therapies.' }
          ],
          explain: {
            'AB': '"However, their widespread overuse" in B contrasts directly with the positive opening in A ("Antibiotics").',
            'BC': '"these stubborn strains" in C refers back to "resistant bacteria" in B.',
            'CD': '"therefore urge stricter prescribing guidelines" in D presents the policy response to the risks raised in C.'
          }
        },
        {
          id: 'rop-4',
          title: 'Cold-Chain Vaccines & Logistics',
          difficulty: 'Standard',
          topic: 'Public Health',
          tip: 'Spot pronoun chains: general requirement → problem in rural regions → engineering response → remaining hurdle → conclusion.',
          blocks: [
            { id: 'A', text: 'Many modern vaccines must remain refrigerated continuously from the factory floor to the local clinic.' },
            { id: 'B', text: 'Maintaining this unbroken cold chain is extraordinarily difficult in remote regions with unreliable electricity grids.' },
            { id: 'C', text: 'Engineers responded by designing insulated, solar-powered coolers capable of holding safe temperatures for several days without grid power.' },
            { id: 'D', text: 'Even these units, however, require trained technicians to monitor temperature sensors and replace worn seals.' },
            { id: 'E', text: 'Reliable immunisation programmes therefore depend equally on durable technology and steady local staffing.' }
          ],
          explain: {
            'AB': '"this unbroken cold chain" in B directly labels the continuous refrigeration introduced in A.',
            'BC': '"Engineers responded" in C solves the electricity-grid challenge described in B.',
            'CD': '"Even these units" in D refers back to the "solar-powered coolers" from C.',
            'DE': '"therefore depend equally on durable technology and steady local staffing" in E synthesises C and D.'
          }
        },
        {
          id: 'rop-5',
          title: 'Evolution of the Printing Press',
          difficulty: 'Challenge',
          topic: 'Media History',
          tip: 'Follow cause-and-effect nouns: copied by hand → movable type → falling prices → wider literacy → rapid spread of ideas.',
          blocks: [
            { id: 'A', text: 'Prior to the mid-fifteenth century, European books were copied laboriously by hand, placing them well beyond the reach of ordinary households.' },
            { id: 'B', text: 'The introduction of movable metal type dramatically shortened production time and lowered the price of printed volumes.' },
            { id: 'C', text: 'As texts became more affordable, merchants, artisans, and townspeople gained a stronger incentive to learn how to read.' },
            { id: 'D', text: 'Rising literacy in turn fuelled demand for pamphlets, maps, and scientific treatises written in everyday local languages.' },
            { id: 'E', text: 'Within a single century, this feedback loop reshaped European scholarship, commerce, and public debate.' }
          ],
          explain: {
            'AB': 'B directly contrasts with hand-copying ("Prior to the mid-fifteenth century") in A.',
            'BC': '"more affordable" in C builds directly on "lowered the price" in B.',
            'CD': '"Rising literacy" in D picks up "learn how to read" from C.',
            'DE': '"this feedback loop" in E summarises the cycle across B, C, and D.'
          }
        },
        {
          id: 'rop-6',
          title: 'Behavioral Nudges in Cafeterias',
          difficulty: 'Challenge',
          topic: 'Psychology',
          tip: 'Distinguish the independent claim from the specific study setup, observed finding, and policy implication.',
          blocks: [
            { id: 'A', text: 'Psychologists studying everyday decision-making often test whether subtle changes in physical layout alter food choices.' },
            { id: 'B', text: 'In one university cafeteria trial, staff moved fresh fruit beside the cash register and placed sugary snacks on a lower rear shelf.' },
            { id: 'C', text: 'No items were banned or repriced, yet fruit sales climbed sharply over the next twelve weeks.' },
            { id: 'D', text: 'Researchers attributed the shift to visual convenience, noting that hungry diners instinctively grab whatever sits closest at eye level.' },
            { id: 'E', text: 'Such findings illustrate how low-cost design nudges can encourage healthier habits without restricting personal freedom.' }
          ],
          explain: {
            'AB': 'B presents a concrete trial illustrating the general research described in A.',
            'BC': 'C reports the outcome of the layout change executed in B.',
            'CD': '"the shift" in D refers back to the sharp climb in fruit sales in C.',
            'DE': '"Such findings" in E wraps up with the broader takeaway.'
          }
        }
      ],
      rfib: [
        {
          id: 'rfib-1',
          title: 'Glacial Melt and Coastal Planning',
          difficulty: 'Core',
          topic: 'Climate',
          tip: 'Sort the word bank by part of speech first (nouns vs verbs vs adjectives) to cut choices in half.',
          parts: [
            'As mountain glaciers continue to retreat, coastal engineers face unprecedented ',
            { id: 0, pos: 'noun', answer: 'uncertainty', explain: '"Unprecedented uncertainty" fits the noun slot after the adjective.' },
            ' when designing protective infrastructure. Traditional sea walls were built on the assumption that historical tide levels would remain relatively ',
            { id: 1, pos: 'adjective', answer: 'stable', explain: 'Describes unchanging tide levels, contrasting with future climate shifts.' },
            '. Today, planners increasingly combine concrete barriers with natural wetlands that can ',
            { id: 2, pos: 'verb', answer: 'cushion', explain: 'Verb following modal "can"; wetlands soften or absorb storm surges.' },
            ' severe storm surges while providing wildlife habitats. Such adaptable approaches are often more ',
            { id: 3, pos: 'adjective', answer: 'economical', explain: 'Adjective describing lower lifetime cost after "more".' },
            ' over several decades than rigid structures requiring constant repair.'
          ],
          pool: ['uncertainty', 'stable', 'cushion', 'economical', 'fragile', 'punish', 'historic']
        },
        {
          id: 'rfib-2',
          title: 'The Economics of Repair',
          difficulty: 'Core',
          topic: 'Sustainability',
          tip: 'Fill the strongest collocation first ("gain ___", "electronic ___") so process of elimination clears the remaining blanks.',
          parts: [
            'For decades, falling manufacturing costs encouraged consumers to replace malfunctioning electronics rather than ',
            { id: 0, pos: 'verb', answer: 'mend', explain: 'Infinitive verb contrasting directly with "replace".' },
            ' them. Recently, however, right-to-repair legislation has gained ',
            { id: 1, pos: 'noun', answer: 'momentum', explain: '"Gain momentum" is an exact academic collocation.' },
            ' in several regions. Under these rules, manufacturers must supply spare components and clear technical manuals to independent ',
            { id: 2, pos: 'plural noun', answer: 'technicians', explain: 'Plural noun referring to people qualified to repair devices.' },
            '. Environmental groups welcome the trend, noting that extending a product’s lifespan dramatically cuts toxic electronic ',
            { id: 3, pos: 'noun', answer: 'waste', explain: 'Completes the compound noun "electronic waste".' },
            ' exported to developing nations.'
          ],
          pool: ['mend', 'momentum', 'technicians', 'waste', 'profits', 'delay', 'customers']
        },
        {
          id: 'rfib-3',
          title: 'Bioluminescence in the Deep Sea',
          difficulty: 'Standard',
          topic: 'Marine Science',
          tip: 'Look at parallel verbs ("to startle... whereas others... to ___") and exact scientific noun phrases.',
          parts: [
            'Far below the sunlit surface of the ocean, darkness is nearly ',
            { id: 0, pos: 'adjective', answer: 'absolute', explain: 'Adjective meaning complete or total — matches "nearly".' },
            '. In this hostile environment, a remarkable majority of marine organisms generate their own light through chemical ',
            { id: 1, pos: 'plural noun', answer: 'reactions', explain: '"Chemical reactions" is the exact scientific collocation.' },
            ' inside specialised cells. Some species deploy brief flashes to startle approaching predators, whereas others use glowing lures to ',
            { id: 2, pos: 'verb', answer: 'attract', explain: 'Verb pairing with "curious prey" (opposite of repelling).' },
            ' curious prey within striking distance. Scientists studying these compounds have adapted them as sensitive markers to ',
            { id: 3, pos: 'verb', answer: 'monitor', explain: 'Verb meaning observe or track cellular activity.' },
            ' cellular changes inside human tissue.'
          ],
          pool: ['absolute', 'reactions', 'attract', 'monitor', 'escape', 'legends', 'shallow']
        },
        {
          id: 'rfib-4',
          title: 'Soil Microbiomes and Crop Yields',
          difficulty: 'Standard',
          topic: 'Agriculture',
          tip: 'Match singular/plural grammar cues carefully — "helps crops ___" needs a base verb.',
          parts: [
            'Healthy farmland contains billions of microscopic bacteria and fungi that break down decaying plant matter into ',
            { id: 0, pos: 'plural noun', answer: 'nutrients', explain: 'Microbes convert organic matter into essential nutrients for roots.' },
            ' easily absorbed by roots. Heavy tillage and excessive chemical sprays, however, can ',
            { id: 1, pos: 'verb', answer: 'disrupt', explain: 'Verb following modal "can" with negative tone matching "excessive".' },
            ' this delicate underground ecosystem over time. To restore long-term soil ',
            { id: 2, pos: 'noun', answer: 'fertility', explain: '"Soil fertility" is the standard agricultural collocation.' },
            ', progressive growers rotate seasonal cover crops and leave organic residue across bare fields. Early trials show these methods help harvests ',
            { id: 3, pos: 'verb', answer: 'withstand', explain: 'Verb meaning endure or resist drought stress.' },
            ' prolonged summer droughts more reliably.'
          ],
          pool: ['nutrients', 'disrupt', 'fertility', 'withstand', 'decorations', 'celebrate', 'height']
        },
        {
          id: 'rfib-5',
          title: 'Noise Exposure in Modern Cities',
          difficulty: 'Challenge',
          topic: 'Public Health',
          tip: 'Watch for subtle register and antonym clues comparing visible hazards with invisible noise.',
          parts: [
            'Air pollution attracts frequent headlines because smog is visibly alarming, yet chronic traffic noise represents a comparably ',
            { id: 0, pos: 'adjective', answer: 'harmful', explain: 'Matches the serious health comparison with air pollution.' },
            ' urban hazard. Long-term exposure to loud roadways elevates stress hormones and ',
            { id: 1, pos: 'verb', answer: 'impairs', explain: 'Third-person singular verb matching "exposure" — hurts sleep quality.' },
            ' deep sleep even when residents believe they have grown used to the hum. Acoustic engineers advocate quieter asphalt blends and dense roadside vegetation to ',
            { id: 2, pos: 'verb', answer: 'dampen', explain: 'Exact collocation for reducing sound intensity ("dampen traffic noise").' },
            ' sound waves before they reach apartment windows. Municipalities adopting these measures often record measurable ',
            { id: 3, pos: 'plural noun', answer: 'gains', explain: '"Measurable gains in community wellbeing" is formal academic usage.' },
            ' in cardiovascular health and school reading scores.'
          ],
          pool: ['harmful', 'impairs', 'dampen', 'gains', 'harvests', 'amplifies', 'minor']
        },
        {
          id: 'rfib-6',
          title: 'Translation in Global Diplomacy',
          difficulty: 'Challenge',
          topic: 'Linguistics',
          tip: 'Use logical modifiers ("nuanced", "precise", "ambiguous") rather than generic adjectives.',
          parts: [
            'International treaty negotiations hinge on exact wording, where a single poorly translated phrase can trigger ',
            { id: 0, pos: 'adjective', answer: 'costly', explain: 'Adjective modifying "disputes" describing severe consequences.' },
            ' disputes years after ratification. Automated translation tools handle routine correspondence rapidly, yet they still struggle with cultural idioms and deliberately ',
            { id: 1, pos: 'adjective', answer: 'ambiguous', explain: 'Diplomats sometimes leave phrases open to interpretation ("deliberately ambiguous").' },
            ' diplomatic compromises. Experienced human interpreters therefore remain ',
            { id: 2, pos: 'adjective', answer: 'indispensable', explain: 'Adjective meaning absolutely essential — follows "therefore remain".' },
            ' during high-stakes summits, conveying not merely literal vocabulary but also hesitation, emphasis, and unspoken ',
            { id: 3, pos: 'noun', answer: 'intent', explain: 'Completes the triad "hesitation, emphasis, and unspoken intent".' },
            '.'
          ],
          pool: ['costly', 'ambiguous', 'indispensable', 'intent', 'seasonal', 'disposable', 'weather']
        }
      ],
      mcqs: [
        {
          id: 'mcqs-1',
          title: 'Micro-libraries in Public Parks',
          difficulty: 'Core',
          topic: 'Community',
          questionType: 'Main Idea',
          tip: 'No negative marking — eliminate extreme or off-topic options and always pick one answer.',
          passage: 'A growing number of municipal councils have installed weatherproof book-sharing cabinets inside neighbourhood parks. Residents are encouraged to borrow any title free of charge and leave a book they have finished in return. Although the cabinets hold far fewer volumes than conventional branches, local librarians note that they attract pedestrians who rarely visit indoor facilities and foster informal conversations among neighbours who might otherwise never interact.',
          question: 'What is the main benefit of park book-sharing cabinets highlighted by local librarians?',
          options: [
            { id: 'A', tag: 'Too extreme', text: 'They completely replace the need for conventional indoor library buildings.', correct: false, explain: 'Too extreme; the passage notes they hold far fewer volumes.' },
            { id: 'B', tag: 'Supported', text: 'They reach casual passers-by and encourage social interaction within the neighbourhood.', correct: true, explain: 'Directly mirrors "attract pedestrians who rarely visit indoor facilities and foster informal conversations".' },
            { id: 'C', tag: 'Contradicted', text: 'They generate substantial rental revenue for municipal councils.', correct: false, explain: 'Contradicted: books are borrowed "free of charge".' },
            { id: 'D', tag: 'Not in text', text: 'They allow residents to reserve rare academic journals online.', correct: false, explain: 'Not mentioned in the passage.' }
          ]
        },
        {
          id: 'mcqs-2',
          title: 'Algorithmic Recommendations in Museums',
          difficulty: 'Standard',
          topic: 'Technology',
          questionType: 'Inference',
          tip: 'Inference questions reward conclusions logically supported by the final takeaway sentence.',
          passage: 'When museums introduced smartphone apps that recommend exhibits based on visitors’ past clicks, curators initially feared that guests would miss unfamiliar masterpieces. A two-year study across four galleries revealed a more nuanced pattern: visitors spent roughly 20 percent longer in rooms containing suggested works, yet nearly half ignored the route entirely when a striking physical display caught their eye along the way. Researchers concluded that digital guides work best as gentle prompts rather than rigid itineraries.',
          question: 'What does the author imply about museum recommendation apps?',
          options: [
            { id: 'A', tag: 'Contradicted', text: 'They eliminate human curiosity during gallery visits.', correct: false, explain: 'Contradicted: nearly half departed from the route when something caught their eye.' },
            { id: 'B', tag: 'Supported', text: 'They are most effective when used as flexible suggestions alongside spontaneous exploration.', correct: true, explain: 'Matches the final sentence: "gentle prompts rather than rigid itineraries".' },
            { id: 'C', tag: 'Not in text', text: 'They forced four galleries to redesign their physical exhibition halls.', correct: false, explain: 'Not stated in the passage.' },
            { id: 'D', tag: 'Opposite', text: 'They caused visitors to spend significantly less time inside every room.', correct: false, explain: 'Opposite: visitors spent roughly 20 percent longer in suggested rooms.' }
          ]
        },
        {
          id: 'mcqs-3',
          title: 'Acoustic Design in Open Offices',
          difficulty: 'Core',
          topic: 'Architecture',
          questionType: 'Specific Detail',
          tip: 'Locate the exact phrase tied to "hurt concentration" before comparing options.',
          passage: 'Early open-plan offices promised seamless collaboration by removing interior walls. However, acoustic surveys soon uncovered a persistent drawback: sudden, intelligible fragments of distant phone calls disrupt concentration far more severely than steady background chatter. Rather than rebuilding private cubicles everywhere, contemporary designers now install sound-absorbing ceiling baffles and designated quiet booths, allowing teams to switch smoothly between discussion and focused solo work.',
          question: 'Why did open-plan offices often hurt employees’ concentration?',
          options: [
            { id: 'A', tag: 'Misplaced detail', text: 'Ceiling baffles made rooms uncomfortably dark and silent.', correct: false, explain: 'Ceiling baffles are part of the modern solution, not the original problem.' },
            { id: 'B', tag: 'Supported', text: 'Clear snippets of overheard phone conversations broke workers’ focus.', correct: true, explain: 'Directly stated: "sudden, intelligible fragments of distant phone calls disrupt concentration".' },
            { id: 'C', tag: 'Opposite', text: 'Constant soft background noise prevented staff from speaking to colleagues.', correct: false, explain: 'The text contrasts background chatter as less disruptive than intelligible calls.' },
            { id: 'D', tag: 'Not in text', text: 'Employees refused to share meeting booths with other teams.', correct: false, explain: 'Not mentioned.' }
          ]
        },
        {
          id: 'mcqs-4',
          title: 'Seed Vaults & Food Security',
          difficulty: 'Standard',
          topic: 'Agriculture',
          questionType: 'Writer’s Purpose',
          tip: 'Ask: WHY did the author include this warning paragraph?',
          passage: 'Deep inside Arctic permafrost, global seed vaults safeguard backup copies of thousands of crop varieties against war, disease, and extreme weather. Although politicians frequently celebrate such facilities as permanent insurance policies for agriculture, agronomists caution that frozen seeds cannot adapt to rising temperatures or emerging pests on their own. Preserving living diversity in farmers’ fields remains just as crucial as keeping duplicate packets inside subterranean chambers.',
          question: 'Why does the author mention the caution from agronomists?',
          options: [
            { id: 'A', tag: 'Too extreme', text: 'To argue that Arctic seed vaults should be permanently closed.', correct: false, explain: 'Too extreme; the author says field diversity is "just as crucial", not that vaults are useless.' },
            { id: 'B', tag: 'Supported', text: 'To stress that cold storage alone cannot replace active conservation on working farms.', correct: true, explain: 'Captures the exact contrast between static frozen backups and evolving living diversity.' },
            { id: 'C', tag: 'Not in text', text: 'To prove that extreme weather has destroyed every Arctic chamber.', correct: false, explain: 'Not stated in the passage.' },
            { id: 'D', tag: 'Contradicted', text: 'To show that frozen seeds automatically evolve resistance to new pests.', correct: false, explain: 'Direct opposite of "cannot adapt… on their own".' }
          ]
        },
        {
          id: 'mcqs-5',
          title: 'The Placebo Effect in Clinical Trials',
          difficulty: 'Challenge',
          topic: 'Medicine',
          questionType: 'Vocabulary in Context',
          tip: 'Substitute each option directly into the sentence and check whether the logic stays intact.',
          passage: 'When pharmaceutical researchers evaluate a new pain reliever, participants in the control group receive an inert pill visually identical to the active medication. Because patient expectation alone can dampen perceived discomfort, scientists compare the drug’s results against this baseline rather than against no treatment at all. Only when the active compound meaningfully outperforms the dummy pill do regulators approve it for wider prescribing.',
          question: 'In the passage, the word "inert" most closely means:',
          options: [
            { id: 'A', tag: 'Opposite', text: 'chemically potent', correct: false, explain: 'Opposite — an inert pill has no active medicinal ingredient.' },
            { id: 'B', tag: 'Supported', text: 'inactive', correct: true, explain: 'Directly contrasts with "the active medication" later in the same sentence.' },
            { id: 'C', tag: 'Not in text', text: 'dangerously unstable', correct: false, explain: 'Does not fit a safe placebo control.' },
            { id: 'D', tag: 'Misplaced detail', text: 'painful to swallow', correct: false, explain: 'Unrelated to pharmacological activity.' }
          ]
        },
        {
          id: 'mcqs-6',
          title: 'Sponge Cities & Stormwater',
          difficulty: 'Challenge',
          topic: 'Civil Engineering',
          questionType: 'Specific Detail',
          tip: 'Check the causal mechanism describing how permeable surfaces prevent flooding.',
          passage: 'For over a century, civil engineers treated urban stormwater as a nuisance to be rushed underground into concrete sewers as quickly as possible. However, intensifying cloudbursts now overwhelm legacy pipes, flooding low-lying streets within minutes. Under the "sponge city" approach, districts replace sealed tarmac with permeable pavements, sunken rain gardens, and restored floodplains that slow and filter runoff locally before gradually recharging groundwater reserves.',
          question: 'How do sponge city features reduce street flooding during intense storms?',
          options: [
            { id: 'A', tag: 'Opposite', text: 'They seal more roads with impermeable concrete to block rain.', correct: false, explain: 'Opposite of replacing sealed tarmac with permeable surfaces.' },
            { id: 'B', tag: 'Not in text', text: 'They redirect rainwater directly into indoor swimming pools.', correct: false, explain: 'Not mentioned.' },
            { id: 'C', tag: 'Supported', text: 'They absorb and slow rainfall at the surface so drainage systems are not overloaded.', correct: true, explain: 'Matches "slow and filter runoff locally before gradually recharging groundwater reserves".' },
            { id: 'D', tag: 'Misplaced detail', text: 'They eliminate the need to forecast intense weather events.', correct: false, explain: 'Not stated in the passage.' }
          ]
        }
      ]
    },

    listening: {
      sst: [
        {
          id: 'sst-1',
          title: 'Urban Tree Canopies & Cooling',
          difficulty: 'Core',
          topic: 'Environment',
          tip: 'Keep a strict 50–70 word count. Capture the shift in perception, 2–3 benefits, and the concluding caveat.',
          transcript: 'For decades, city planners viewed street trees mainly as decorative features meant to soften concrete boulevards. Today, urban climate researchers treat them as essential public infrastructure. Studies show that neighbourhoods with dense tree canopies stay up to four degrees cooler during summer heatwaves than treeless districts nearby. In addition to shading pavements and releasing cooling moisture, trees filter airborne particles and reduce storm runoff by slowing heavy rainfall before it overwhelms city drains. However, planting saplings alone is not enough. Municipalities must fund long-term irrigation and soil maintenance, especially in lower-income districts where heat risk is often highest.',
          noteOutline: [
            'Opening: Street trees shifted from decoration → essential infrastructure',
            'Key evidence: Up to 4°C cooler · filter air · slow storm runoff',
            'Conclusion: Saplings alone fail without long-term irrigation & maintenance in high-risk districts'
          ],
          keywords: ['tree', 'canop', 'cool', 'heat', 'shade', 'infrastructure', 'runoff', 'maintenance', 'irrigation', 'lower-income', 'district'],
          model: 'The lecture explains that urban trees are now recognised as vital infrastructure rather than mere decoration. Dense canopies cool cities during heatwaves, filter air pollution, and reduce storm runoff by slowing rainfall. However, the speaker stresses that planting saplings is insufficient without long-term funding for irrigation and maintenance, particularly in lower-income neighbourhoods facing the greatest heat risks.'
        },
        {
          id: 'sst-2',
          title: 'Language Revitalisation Apps',
          difficulty: 'Core',
          topic: 'Linguistics',
          tip: 'Paraphrase key contrasts ("cannot replace elders" → "complement live interaction") instead of copying verbatim.',
          transcript: 'Linguists estimate that nearly half of the world’s seven thousand languages could fall silent before the end of this century. While formal classroom programmes remain valuable, they often struggle to reach younger speakers living outside traditional communities. Recently, several indigenous groups have partnered with software developers to build mobile apps featuring native audio recordings, everyday dialogues, and spaced-repetition flashcards. These tools cannot replace fluent conversation with elders, yet researchers report they noticeably raise confidence among heritage learners who previously felt embarrassed about mispronouncing unfamiliar sounds. Ultimately, digital platforms work best when they bridge solitary practice with real community gatherings.',
          noteOutline: [
            'Opening: Nearly half of 7,000 languages risk disappearing',
            'Key evidence: Mobile apps (native audio, flashcards) reach distant learners & lift confidence',
            'Conclusion: Apps complement — not replace — elders and live community conversation'
          ],
          keywords: ['language', 'endangered', 'seven thousand', 'app', 'mobile', 'audio', 'confidence', 'elder', 'community', 'heritage'],
          model: 'The speaker discusses how digital apps are supporting the preservation of endangered languages. Although classroom instruction and conversations with elders remain irreplaceable, mobile tools offering native audio and flashcards help distant heritage learners build confidence without fear of making mistakes. Ultimately, the lecture concludes that technology is most effective when it complements, rather than replaces, live community interaction.'
        },
        {
          id: 'sst-3',
          title: 'Microplastics in Freshwater Rivers',
          difficulty: 'Standard',
          topic: 'Ecology',
          tip: 'Capture the problem source (synthetic laundry fibres), pathway (sediment → food chain), and solution.',
          transcript: 'Most public attention around plastic pollution focuses on floating islands of debris in the open ocean. Yet recent sampling shows that freshwater rivers act as both major highways and long-term traps for microscopic plastic fibres. Synthetic textiles shed tiny strands during household laundry cycles, and wastewater plants cannot capture every particle. Once settled in river sediment, these fragments can be ingested by insects and bottom-feeding fish, gradually moving up the food chain. Environmental engineers propose pairing stricter textile design standards with upgraded washing-machine filters, arguing that stopping fibres at their domestic source is far cheaper than attempting to clean contaminated waterways later.',
          noteOutline: [
            'Opening: Rivers trap microscopic plastic fibres (not just oceans)',
            'Key evidence: Household laundry → missed by plants → sediment → food chain',
            'Conclusion: Textile standards + machine filters beat costly river clean-ups'
          ],
          keywords: ['river', 'freshwater', 'microplastic', 'fibre', 'laundry', 'wastewater', 'sediment', 'food chain', 'filter', 'source'],
          model: 'The lecture highlights that freshwater rivers accumulate significant microplastic pollution, largely from synthetic fibres shed during household laundry and missed by wastewater plants. These particles settle in sediment and enter the food chain through aquatic organisms. Engineers recommend combining improved textile standards with washing-machine filters, concluding that preventing contamination at its source is much more economical than cleaning polluted rivers afterwards.'
        },
        {
          id: 'sst-4',
          title: 'Telemedicine in Rural Healthcare',
          difficulty: 'Standard',
          topic: 'Medicine',
          tip: 'Balance both benefits and stated limitations — balanced summaries score strongest on Content.',
          transcript: 'For patients residing hours away from regional hospitals, attending a fifteen-minute specialist consultation once meant losing an entire workday and paying steep travel expenses. Telemedicine has transformed that barrier by connecting rural clinics directly to urban cardiologists, dermatologists, and mental-health counsellors via encrypted video links. Follow-up appointments are now completed more reliably, reducing avoidable emergency admissions. Nevertheless, physicians stress that virtual care relies heavily on dependable broadband connections and still cannot replace hands-on physical examinations, laboratory tests, or urgent surgical interventions. Health ministries should therefore treat video clinics as an integrated supplement rather than a cheaper replacement for local hospitals.',
          noteOutline: [
            'Opening: Telemedicine cuts long rural travel & lost workdays',
            'Key evidence: Video links connect specialists → better follow-ups, fewer emergencies',
            'Conclusion: Needs reliable broadband; supplements rather than replaces local hospitals'
          ],
          keywords: ['telemedicine', 'rural', 'video', 'specialist', 'travel', 'follow-up', 'broadband', 'physical', 'hospital', 'supplement'],
          model: 'The speaker explains that telemedicine dramatically improves rural healthcare by connecting remote patients to urban specialists via video, cutting travel costs and reducing avoidable emergency visits. However, virtual consultations still depend on reliable broadband and cannot substitute for physical examinations or urgent surgery. Consequently, the lecture concludes that health ministries should integrate telemedicine as a supplement alongside local clinics rather than replacing them.'
        },
        {
          id: 'sst-5',
          title: 'Battery Recycling Challenges',
          difficulty: 'Challenge',
          topic: 'Energy',
          tip: 'Listen carefully for the technical obstacle (complex glued packs) and the design recommendation.',
          transcript: 'Electric vehicles rely heavily on lithium, cobalt, and nickel, minerals whose mining carries substantial environmental and social costs. As the first large wave of vehicle batteries approaches retirement, analysts emphasise the urgent need for large-scale recycling rather than landfill disposal. Currently, however, separating valuable metals remains expensive because manufacturers glue and weld battery packs in dozens of incompatible designs. Engineers now advocate standardised modular casing and clearer chemical labelling from the outset. If recycling economics improve alongside smarter manufacturing, retired batteries could supply a significant fraction of future clean-transport materials while shrinking pressure on fragile mining regions.',
          noteOutline: [
            'Opening: EV battery minerals carry mining costs; recycling needed as packs retire',
            'Key evidence: Incompatible glued/welded designs make metal recovery expensive',
            'Conclusion: Standardised modular design + labelling will lower costs & mining pressure'
          ],
          keywords: ['battery', 'recycling', 'lithium', 'cobalt', 'mining', 'incompatible', 'glue', 'modular', 'label', 'electric'],
          model: 'The lecture addresses the urgency of recycling retired electric-vehicle batteries to recover scarce metals such as lithium and cobalt while curbing mining impacts. Currently, recovery remains costly because varied glued and welded designs impede disassembly. Engineers therefore recommend standardised modular casings and clearer chemical labelling, arguing that smarter manufacturing can make recycled materials supply a substantial share of future clean transport.'
        }
      ],
      mcqm: [
        {
          id: 'lmcqm-1',
          title: 'Museum Lighting & Conservation',
          difficulty: 'Core',
          topic: 'Arts & Heritage',
          tip: 'Read every option BEFORE pressing Play so you can verify facts actively during the single playback.',
          transcript: 'Welcome to today’s conservation briefing. Protecting centuries-old watercolours poses a delicate balance between visibility and preservation. Ultraviolet rays and high light intensity fade organic pigments irreversibly, so our gallery limits illumination on delicate paper works to fifty lux. Modern LED fixtures have helped dramatically because they emit virtually no infrared heat or ultraviolet light compared with older halogen lamps. Even so, we still rotate sensitive drawings back into dark climate-controlled storage every six months. We do not allow flash photography in these rooms, although handheld phones without flash are permitted for personal study.',
          question: 'Which of the following points does the speaker make? (Choose all that apply)',
          options: [
            { id: 'A', tag: 'Supported', text: 'High light exposure permanently damages organic pigments in watercolours.', correct: true, explain: 'Speaker states UV rays and high intensity "fade organic pigments irreversibly".' },
            { id: 'B', tag: 'Opposite', text: 'Modern LED lights emit more heat than traditional halogen lamps.', correct: false, explain: 'Opposite: LEDs emit "virtually no infrared heat".' },
            { id: 'C', tag: 'Supported', text: 'Sensitive drawings are periodically returned to dark storage.', correct: true, explain: 'Speaker notes they rotate drawings into dark storage "every six months".' },
            { id: 'D', tag: 'Contradicted', text: 'Visitors are strictly prohibited from bringing smartphones into the gallery.', correct: false, explain: 'Contradicted: phones without flash are permitted.' },
            { id: 'E', tag: 'Not in text', text: 'Watercolours require brighter light than oil paintings to remain intact.', correct: false, explain: 'Not mentioned; oil paintings are not discussed.' }
          ]
        },
        {
          id: 'lmcqm-2',
          title: 'Vertical Farming Trade-offs',
          difficulty: 'Standard',
          topic: 'Agriculture',
          tip: 'Track both sides of the speaker’s "On the downside" pivot — multi-select items often pull one detail from each half.',
          transcript: 'Indoor vertical farms promise year-round harvests right beside urban supermarkets. Because crops grow in stacked hydroponic trays, water use drops by up to ninety percent compared with open-field agriculture, and sealed rooms largely eliminate the need for chemical pesticides. On the downside, artificial LED lighting consumes substantial electricity, which makes leafy greens and herbs profitable today while heavier staple crops like wheat remain far too expensive indoors. Investors are therefore watching falling renewable power costs closely before expanding into higher-calorie crops.',
          question: 'Which statements accurately reflect the recording? (Choose all that apply)',
          options: [
            { id: 'A', tag: 'Supported', text: 'Stacked hydroponic farms use considerably less water than conventional fields.', correct: true, explain: 'Speaker mentions water use drops "by up to ninety percent".' },
            { id: 'B', tag: 'Supported', text: 'Sealed indoor rooms allow farmers to avoid most chemical pesticides.', correct: true, explain: 'Directly stated: "sealed rooms largely eliminate the need for chemical pesticides".' },
            { id: 'C', tag: 'Opposite', text: 'Wheat is currently the most profitable crop grown in vertical farms.', correct: false, explain: 'Opposite: wheat remains "far too expensive indoors".' },
            { id: 'D', tag: 'Contradicted', text: 'Vertical farms require no electricity because they rely solely on natural sunlight.', correct: false, explain: 'Contradicted: artificial LED lighting consumes substantial electricity.' },
            { id: 'E', tag: 'Contradicted', text: 'Leafy greens cannot survive in hydroponic trays.', correct: false, explain: 'Contradicted: leafy greens and herbs are currently profitable.' }
          ]
        },
        {
          id: 'lmcqm-3',
          title: 'University Peer-Tutoring Programmes',
          difficulty: 'Standard',
          topic: 'Education',
          tip: 'Notice who benefits unexpectedly according to the speaker — not just struggling first-year students.',
          transcript: 'Three years ago, our engineering faculty launched a voluntary peer-tutoring scheme pairing second-year mentors with incoming first-year students struggling in calculus. Initially we expected benefits mainly for the newcomers, and indeed their pass rates jumped by fourteen percent. What surprised evaluators most, however, was that the senior tutors also achieved stronger final-year grades because teaching forced them to re-examine foundational proofs carefully. One drawback remains: sessions fill up quickly before mid-term exams, so we are recruiting additional mentors for autumn.',
          question: 'Which facts are mentioned in the briefing? (Choose all that apply)',
          options: [
            { id: 'A', tag: 'Supported', text: 'Pass rates improved among incoming students attending the sessions.', correct: true, explain: 'Speaker explicitly notes newcomers’ pass rates "jumped by fourteen percent".' },
            { id: 'B', tag: 'Supported', text: 'Mentors unexpectedly benefited academically from teaching younger peers.', correct: true, explain: 'Senior tutors achieved stronger grades by re-examining foundational proofs.' },
            { id: 'C', tag: 'Contradicted', text: 'Attendance at tutoring is strictly compulsory for every first-year student.', correct: false, explain: 'Contradicted: described as a "voluntary peer-tutoring scheme".' },
            { id: 'D', tag: 'Not in text', text: 'The faculty plans to replace human tutors with paid online chatbots.', correct: false, explain: 'Not mentioned; they are recruiting additional human mentors.' },
            { id: 'E', tag: 'Contradicted', text: 'Demand for tutoring slots disappears right before mid-term exams.', correct: false, explain: 'Opposite: sessions "fill up quickly before mid-term exams".' }
          ]
        },
        {
          id: 'lmcqm-4',
          title: 'Ocean Desalination Plants',
          difficulty: 'Challenge',
          topic: 'Water Engineering',
          tip: 'Avoid ticking plausible real-world facts unless the speaker actually says them in THIS recording.',
          transcript: 'Coastal cities facing prolonged drought increasingly turn to reverse-osmosis desalination to guarantee drinking water. Modern pressure-recovery devices have cut the electricity needed per cubic metre roughly in half compared with plants built in the 1990s. Still, desalination produces highly concentrated salty brine that must be diffused carefully offshore to avoid harming seafloor ecosystems. Because pumping seawater uphill remains energy-intensive, water planners typically pair desalination with aggressive leak repair and greywater recycling rather than treating it as a standalone fix.',
          question: 'Which claims are supported by the speaker? (Choose all that apply)',
          options: [
            { id: 'A', tag: 'Supported', text: 'Modern equipment has substantially lowered the electricity required by desalination plants.', correct: true, explain: 'Pressure-recovery devices "cut the electricity needed… roughly in half".' },
            { id: 'B', tag: 'Supported', text: 'Concentrated brine discharge can harm marine life if not dispersed properly.', correct: true, explain: 'Directly stated: must be diffused carefully to avoid harming seafloor ecosystems.' },
            { id: 'C', tag: 'Too extreme', text: 'Desalination has completely eliminated water leaks inside urban pipe networks.', correct: false, explain: 'Contradicted: planners pair desalination with leak repair.' },
            { id: 'D', tag: 'Not in text', text: 'Reverse-osmosis plants are primarily built inside landlocked mountain nations.', correct: false, explain: 'Not stated; the talk specifies "coastal cities".' },
            { id: 'E', tag: 'Contradicted', text: 'Water planners treat desalination as the sole solution to prolonged drought.', correct: false, explain: 'Opposite: explicitly warned against "treating it as a standalone fix".' }
          ]
        }
      ],
      lfib: [
        {
          id: 'lfib-1',
          title: 'Antarctic Research Stations',
          difficulty: 'Core',
          topic: 'Polar Science',
          tip: 'Keep your eyes slightly ahead of the speaker so each blank arrives cleanly in focus. Watch double letters and plural -s endings.',
          transcript: 'Operating a scientific station in Antarctica demands extraordinary logistical planning. During the brief summer window, cargo ships deliver fuel, laboratory instruments, and non-perishable food supplies needed to sustain crews through the harsh winter. Because extreme cold preserves virtually all biological material, researchers must follow strict environmental guidelines and transport every kilogram of waste back off the continent.',
          parts: [
            'Operating a scientific station in Antarctica demands extraordinary ',
            { id: 0, answer: 'logistical', trap: '-al adjective ending' },
            ' planning. During the brief summer window, cargo ships deliver fuel, laboratory ',
            { id: 1, answer: 'instruments', trap: 'plural -s ending' },
            ', and non-perishable food supplies needed to sustain crews through the harsh winter. Because extreme cold preserves virtually all biological material, researchers must follow strict environmental ',
            { id: 2, answer: 'guidelines', trap: 'compound plural noun' },
            ' and transport every kilogram of waste back off the ',
            { id: 3, answer: 'continent', trap: 'common spelling: -i-n-e-n-t' },
            '.'
          ]
        },
        {
          id: 'lfib-2',
          title: 'Behavioural Economics & Default Choices',
          difficulty: 'Core',
          topic: 'Economics',
          tip: 'Listen carefully for consonant endings and double-m spellings ("commitments").',
          transcript: 'Economists studying consumer behaviour discovered that seemingly minor changes in default settings dramatically shape public decisions. When employers automatically enrol new staff in retirement savings plans while allowing them to withdraw anytime, participation rates soar. This approach preserves individual freedom yet counters the human tendency to postpone important financial commitments.',
          parts: [
            'Economists studying consumer behaviour discovered that seemingly minor changes in ',
            { id: 0, answer: 'default', trap: 'au vowel pairing' },
            ' settings dramatically shape public decisions. When employers automatically enrol new staff in ',
            { id: 1, answer: 'retirement', trap: 'keep silent e before -ment' },
            ' savings plans while allowing them to withdraw anytime, participation rates soar. This approach preserves individual ',
            { id: 2, answer: 'freedom', trap: 'double ee + -dom' },
            ' yet counters the human tendency to postpone important financial ',
            { id: 3, answer: 'commitments', trap: 'double m, single t, plural -s' },
            '.'
          ]
        },
        {
          id: 'lfib-3',
          title: 'Acoustics of Historic Theatres',
          difficulty: 'Standard',
          topic: 'Architecture',
          tip: 'Check tricky vowel sequences ("dialogue", "audience") right after the recording finishes.',
          transcript: 'Architects studying ancient stone amphitheatres long wondered how quiet dialogue travelled effortlessly to spectators seated at the very top row. Acoustic testing later revealed that stepped limestone seating acts like a natural filter, suppressing low-frequency background wind while reflecting higher vocal tones cleanly across the entire audience.',
          parts: [
            'Architects studying ancient stone amphitheatres long wondered how quiet ',
            { id: 0, answer: 'dialogue', trap: '-ogue ending (UK/standard)' },
            ' travelled effortlessly to spectators seated at the very top row. Acoustic testing later revealed that stepped limestone seating acts like a natural ',
            { id: 1, answer: 'filter', trap: '-er ending' },
            ', suppressing low-frequency background wind while reflecting higher vocal tones cleanly across the entire ',
            { id: 2, answer: 'audience', trap: 'au + -ience ending' },
            '.'
          ]
        },
        {
          id: 'lfib-4',
          title: 'Geothermal Heating Networks',
          difficulty: 'Standard',
          topic: 'Energy',
          tip: 'Watch -tion/-sion and silent vowels in technical energy vocabulary.',
          transcript: 'Cities located above volcanic bedrock can pump naturally heated underground water through insulated pipelines to warm thousands of apartments simultaneously. Unlike solar or wind generation, geothermal plants deliver steady output regardless of seasonal weather. Although initial drilling requires substantial investment, long-term operating expenses remain remarkably predictable over several decades.',
          parts: [
            'Cities located above volcanic bedrock can pump naturally heated underground water through ',
            { id: 0, answer: 'insulated', trap: '-lated ending' },
            ' pipelines to warm thousands of apartments simultaneously. Unlike solar or wind ',
            { id: 1, answer: 'generation', trap: '-tion noun ending' },
            ', geothermal plants deliver steady output regardless of seasonal weather. Although initial drilling requires substantial ',
            { id: 2, answer: 'investment', trap: '-ment ending' },
            ', long-term operating expenses remain remarkably ',
            { id: 3, answer: 'predictable', trap: '-able ending' },
            ' over several decades.'
          ]
        },
        {
          id: 'lfib-5',
          title: 'Typography & Reading Speed',
          difficulty: 'Challenge',
          topic: 'Design',
          tip: 'Watch academic suffixes ("-ability", "-ments") and double consonants ("legibility").',
          transcript: 'Graphic designers testing digital interfaces discovered that line length strongly influences reading endurance. Paragraphs stretched across wide desktop monitors force readers’ eyes to jump awkwardly back to the left margin, increasing fatigue and comprehension errors. Restricting text columns to roughly seventy characters improves legibility and allows visitors to absorb dense technical documentation more accurately.',
          parts: [
            'Graphic designers testing digital interfaces discovered that line length strongly influences reading ',
            { id: 0, answer: 'endurance', trap: '-ance ending' },
            '. Paragraphs stretched across wide desktop monitors force readers’ eyes to jump awkwardly back to the left margin, increasing fatigue and ',
            { id: 1, answer: 'comprehension', trap: '-sion ending' },
            ' errors. Restricting text columns to roughly seventy characters improves ',
            { id: 2, answer: 'legibility', trap: '-ibility suffix' },
            ' and allows visitors to absorb dense technical ',
            { id: 3, answer: 'documentation', trap: '-ation suffix' },
            ' more accurately.'
          ]
        }
      ],
      hcs: [
        {
          id: 'hcs-1',
          title: 'Urban Cycling Infrastructure',
          difficulty: 'Core',
          topic: 'Transport',
          tip: 'Anchor the FIRST 10 seconds (topic/problem) and LAST 10 seconds (conclusion) — distractors usually copy middle words without the conclusion.',
          transcript: 'For years, municipal transport surveys showed that a large share of commuters wanted to cycle to work but felt unsafe sharing fast lanes with heavy trucks. When one city replaced painted bike strips with physically separated cycle tracks protected by low concrete curbs, weekday ridership doubled within eighteen months. Crucially, the sharpest growth came from older adults and parents carrying young children—groups who had rarely cycled on unprotected roads. The project demonstrates that rider safety, rather than promotional campaigns alone, unlocks widespread active transport.',
          options: [
            { id: 'A', tag: 'Supported', text: 'Replacing painted lanes with physically protected cycle tracks dramatically boosted ridership, especially among cautious groups such as older adults and parents, proving safety drives adoption.', correct: true, explain: 'Captures the full scope: cause (protected tracks), evidence (doubled ridership among older adults & parents), and conclusion.' },
            { id: 'B', tag: 'Opposite', text: 'Advertising campaigns alone convinced commuters to buy bicycles and ride alongside heavy trucks in mixed traffic lanes.', correct: false, explain: 'Opposite: the speaker says safety, not ads alone, drives adoption.' },
            { id: 'C', tag: 'Distorted', text: 'The city banned parents from riding with young children after weekday accidents doubled over eighteen months.', correct: false, explain: 'Fabricated distortion of the data.' },
            { id: 'D', tag: 'Contradicted', text: 'Municipal surveys found that commuters prefer driving because painted bike strips already make roads completely safe.', correct: false, explain: 'Contradicted by the opening statement.' }
          ]
        },
        {
          id: 'hcs-2',
          title: 'Feedback and Learning',
          difficulty: 'Standard',
          topic: 'Education',
          tip: 'Compare the experimental condition vs control condition before selecting the summary.',
          transcript: 'Classroom experiments comparing grading styles consistently find an intriguing contrast. When students receive only a numerical score, most glance briefly at the figure and ignore written suggestions attached below it. By contrast, when teachers return essays with targeted comments and withhold the grade for forty-eight hours, learners read feedback far more carefully and make stronger revisions on their next draft. The takeaway is straightforward: timing and presentation can determine whether feedback genuinely improves performance.',
          options: [
            { id: 'A', tag: 'Opposite', text: 'Numerical scores motivate students to revise essays more thoroughly than written comments ever can.', correct: false, explain: 'Opposite of the study finding.' },
            { id: 'B', tag: 'Supported', text: 'Withholding grades briefly while delivering targeted comments encourages learners to act on feedback and improve future drafts.', correct: true, explain: 'Accurately captures the experiment, comparison, and main conclusion.' },
            { id: 'C', tag: 'Too extreme', text: 'Teachers should stop grading all student assignments permanently because numbers cause unnecessary stress.', correct: false, explain: 'Too extreme; grades were delayed 48 hours, not banned.' },
            { id: 'D', tag: 'Not in text', text: 'Most students ignore both written comments and numerical scores whenever essays are returned online.', correct: false, explain: 'Online return is not mentioned.' }
          ]
        },
        {
          id: 'hcs-3',
          title: 'Daylight in Hospital Recovery',
          difficulty: 'Standard',
          topic: 'Architecture & Health',
          tip: 'Beware summaries that exaggerate findings ("eliminated all medication") vs measured comparisons.',
          transcript: 'A landmark hospital study compared surgical patients recovering in two nearly identical wards. One group looked out onto leafy courtyard trees illuminated by natural daylight, while the other faced a windowless brick wall. Over several years, patients with garden views required slightly lower doses of pain medication, experienced fewer minor complications, and were discharged nearly a full day earlier on average. Modern hospital architects increasingly incorporate daylight and greenery not as cosmetic luxuries, but as measurable aids to clinical recovery.',
          options: [
            { id: 'A', tag: 'Supported', text: 'A comparative study found that hospital patients with natural light and tree views needed less pain medication and went home sooner, encouraging biophilic hospital design.', correct: true, explain: 'Covers setup, key outcomes, and modern architectural takeaway accurately.' },
            { id: 'B', tag: 'Too extreme', text: 'Access to garden windows completely eliminated the need for surgical doctors and prescription painkillers.', correct: false, explain: 'Severely exaggerated — patients needed "slightly lower doses", not zero.' },
            { id: 'C', tag: 'Opposite', text: 'Patients facing brick walls recovered faster because trees outside distracted nurses during rounds.', correct: false, explain: 'Opposite of the recorded outcome.' },
            { id: 'D', tag: 'Not in text', text: 'Most hospitals have demolished courtyard gardens to expand underground staff parking garages.', correct: false, explain: 'Not mentioned anywhere.' }
          ]
        },
        {
          id: 'hcs-4',
          title: 'Digital Archiving & Obsolescence',
          difficulty: 'Challenge',
          topic: 'Information Science',
          tip: 'Watch the contrast between fragile physical paper and surprisingly short-lived digital media.',
          transcript: 'Many institutions assume that scanning historic photographs onto hard drives guarantees permanent survival. Yet archivists warn of a hidden paradox: well-stored paper documents can endure five hundred years, whereas magnetic disks, optical discs, and proprietary software formats often become unreadable within two decades. Long-term digital preservation is therefore not a one-time scanning event, but an ongoing cycle of duplicating files, converting formats, and checking data integrity every few years.',
          options: [
            { id: 'A', tag: 'Contradicted', text: 'Once documents are scanned onto optical discs, institutions never need to check or upgrade them again.', correct: false, explain: 'Direct opposite of "not a one-time scanning event".' },
            { id: 'B', tag: 'Not in text', text: 'Historians have demanded an end to all digital scanning in favour of stone tablets.', correct: false, explain: 'Not mentioned.' },
            { id: 'C', tag: 'Supported', text: 'Because digital storage and software age far faster than paper, preserving scanned archives requires continuous migration and maintenance rather than one-off copying.', correct: true, explain: 'Captures the paradox, timeframe, and conclusion completely.' },
            { id: 'D', tag: 'Too narrow', text: 'Proprietary image formats are guaranteed to remain readable for five centuries without updates.', correct: false, explain: 'Confuses paper lifespan (500 years) with digital lifespan (2 decades).' }
          ]
        }
      ],
      hiw: [
        {
          id: 'hiw-1',
          title: 'Renewable Grid Storage',
          difficulty: 'Core',
          topic: 'Energy',
          tip: 'Track content words (nouns, verbs, adjectives) — never waste clicks on function words like "the", "a", or "of".',
          spokenText: 'As solar and wind power supply a larger share of electricity, engineers face the challenge of balancing uneven generation. Large battery stations store surplus afternoon energy and release it rapidly during peak evening demand. Although initial construction costs remain high, declining lithium prices have made grid storage increasingly practical for utilities worldwide.',
          displayedText: 'As solar and wind power supply a smaller share of electricity, engineers face the challenge of balancing uneven generation. Large battery stations store surplus morning energy and release it slowly during peak evening demand. Although initial construction costs remain high, rising lithium prices have made grid storage increasingly practical for utilities worldwide.',
          wrongIndices: [
            { index: 7, shown: 'smaller', spoken: 'larger', kind: 'Antonym' },
            { index: 24, shown: 'morning', spoken: 'afternoon', kind: 'Time shift' },
            { index: 29, shown: 'slowly', spoken: 'rapidly', kind: 'Antonym' },
            { index: 40, shown: 'rising', spoken: 'declining', kind: 'Antonym' }
          ]
        },
        {
          id: 'hiw-2',
          title: 'Pollinator Habitats on Farms',
          difficulty: 'Core',
          topic: 'Agriculture',
          tip: 'Always double-check numbers ("three" vs "five") and size/density adjectives.',
          spokenText: 'Agricultural researchers tested whether planting strips of native wildflowers along crop borders improves harvest yields. Over three seasons, fields lined with flowers attracted diverse bee populations and produced noticeably heavier fruit harvests. Farmers also reported fewer pest outbreaks because predatory insects sheltered inside the dense border plants.',
          displayedText: 'Agricultural researchers tested whether planting strips of imported wildflowers along crop borders improves harvest yields. Over five seasons, fields lined with flowers attracted diverse bee populations and produced noticeably lighter fruit harvests. Farmers also reported fewer pest outbreaks because predatory insects sheltered inside the thin border plants.',
          wrongIndices: [
            { index: 7, shown: 'imported', spoken: 'native', kind: 'Antonym' },
            { index: 16, shown: 'five', spoken: 'three', kind: 'Number' },
            { index: 29, shown: 'lighter', spoken: 'heavier', kind: 'Antonym' },
            { index: 44, shown: 'thin', spoken: 'dense', kind: 'Antonym' }
          ]
        },
        {
          id: 'hiw-3',
          title: 'Satellite Wildfire Detection',
          difficulty: 'Standard',
          topic: 'Technology',
          tip: 'If unsure about a word, DO NOT click — a wrong click costs −1 while a missed error only costs 0.',
          spokenText: 'Thermal cameras mounted aboard orbital satellites now alert emergency dispatchers within minutes when forest fires ignite in remote valleys. Earlier ground watchtowers struggled to spot smoke during cloudy nights, allowing small flames to expand unchecked across dry timber before crews arrived.',
          displayedText: 'Optical cameras mounted aboard orbital satellites now alert emergency dispatchers within hours when forest fires ignite in remote valleys. Earlier ground watchtowers struggled to spot smoke during sunny nights, allowing small flames to expand unchecked across wet timber before crews arrived.',
          wrongIndices: [
            { index: 0, shown: 'Optical', spoken: 'Thermal', kind: 'Related word' },
            { index: 11, shown: 'hours', spoken: 'minutes', kind: 'Time shift' },
            { index: 27, shown: 'sunny', spoken: 'cloudy', kind: 'Antonym' },
            { index: 36, shown: 'wet', spoken: 'dry', kind: 'Antonym' }
          ]
        },
        {
          id: 'hiw-4',
          title: 'Public Transit Accessibility',
          difficulty: 'Standard',
          topic: 'Urban Design',
          tip: 'Move your cursor smoothly beneath each line as you listen so you catch substitutions immediately.',
          spokenText: 'Modern subway stations increasingly install tactile floor strips, audible arrival chimes, and wide automatic gates to assist passengers with visual or mobility needs. Planners note that these thoughtful upgrades ultimately speed up boarding for every commuter, including parents pushing strollers and travellers carrying heavy suitcases.',
          displayedText: 'Modern subway stations increasingly install smooth floor strips, silent arrival chimes, and narrow automatic gates to assist passengers with visual or mobility needs. Planners note that these thoughtful upgrades ultimately hold up boarding for every commuter, including parents pushing strollers and travellers carrying light suitcases.',
          wrongIndices: [
            { index: 5, shown: 'smooth', spoken: 'tactile', kind: 'Antonym' },
            { index: 8, shown: 'silent', spoken: 'audible', kind: 'Antonym' },
            { index: 12, shown: 'narrow', spoken: 'wide', kind: 'Antonym' },
            { index: 30, shown: 'hold', spoken: 'speed', kind: 'Antonym' },
            { index: 43, shown: 'light', spoken: 'heavy', kind: 'Antonym' }
          ]
        },
        {
          id: 'hiw-5',
          title: 'Glacier Ice-Core Evidence',
          difficulty: 'Challenge',
          topic: 'Climate Science',
          tip: 'Listen at 1.0× or 1.15× exam challenge pace once you master the Core items.',
          spokenText: 'Drilling deep cylinders of ancient ice from polar sheets lets climatologists reconstruct atmospheric composition across hundreds of millennia. Microscopic air bubbles sealed inside each compressed layer preserve direct samples of historical methane and carbon dioxide, offering objective benchmarks for testing modern climate simulations.',
          displayedText: 'Drilling shallow cylinders of ancient ice from polar sheets lets climatologists reconstruct atmospheric composition across dozens of millennia. Microscopic air bubbles sealed inside each expanded layer preserve direct samples of historical methane and carbon dioxide, offering subjective benchmarks for testing older climate simulations.',
          wrongIndices: [
            { index: 1, shown: 'shallow', spoken: 'deep', kind: 'Antonym' },
            { index: 15, shown: 'dozens', spoken: 'hundreds', kind: 'Quantity' },
            { index: 24, shown: 'expanded', spoken: 'compressed', kind: 'Antonym' },
            { index: 36, shown: 'subjective', spoken: 'objective', kind: 'Antonym' },
            { index: 40, shown: 'older', spoken: 'modern', kind: 'Antonym' }
          ]
        }
      ],
      mcqs: [
        {
          id: 'lmcqs-1',
          title: 'Sleep and Athletic Recovery',
          difficulty: 'Core',
          topic: 'Sports Science',
          questionType: 'Main Recommendation',
          tip: 'Listen for verbs like "advised", "urged", or "should" near the end of the clip.',
          transcript: 'Coaches often spend fortunes on ice baths and compression gear, yet sports physiologists argue that extra sleep delivers the most consistent recovery gains. In one university trial, basketball players who extended their nightly rest from seven to nine hours improved both sprint speed and free-throw accuracy within just five weeks. Rather than chasing expensive gadgets, the researcher advised young athletes to protect a regular bedtime first.',
          question: 'What is the researcher’s main recommendation to young athletes?',
          options: [
            { id: 'A', tag: 'Opposite', text: 'Invest in daily ice baths before adjusting sleep habits.', correct: false, explain: 'Opposite of the speaker’s advice.' },
            { id: 'B', tag: 'Supported', text: 'Prioritise a consistent, longer sleep schedule over costly recovery tools.', correct: true, explain: 'Directly matches "protect a regular bedtime first" rather than chasing expensive gadgets.' },
            { id: 'C', tag: 'Misplaced detail', text: 'Limit nightly rest to seven hours before competitive tournaments.', correct: false, explain: 'Seven hours was the baseline before extending to nine hours.' },
            { id: 'D', tag: 'Not in text', text: 'Avoid practising free throws during intensive five-week trials.', correct: false, explain: 'Not stated.' }
          ]
        },
        {
          id: 'lmcqs-2',
          title: 'Paper Books vs E-Readers',
          difficulty: 'Standard',
          topic: 'Psychology',
          questionType: 'Specific Reason',
          tip: 'Cue in on "likely because" — speakers often place the exact answer immediately after causal phrases.',
          transcript: 'When comparing reading comprehension across formats, cognitive scientists notice a surprising nuance. For short news updates or light fiction, paper books and e-readers yield almost identical understanding. However, when students study dense academic chapters requiring close recall of dates and sequence, printed pages consistently hold a slight advantage—likely because physical layout gives the brain spatial landmarks such as where a paragraph appeared on the page.',
          question: 'Why do printed pages sometimes support better recall of complex texts?',
          options: [
            { id: 'A', tag: 'Not in text', text: 'They contain fewer dates and historical facts than digital editions.', correct: false, explain: 'Not mentioned.' },
            { id: 'B', tag: 'Supported', text: 'Their physical layout provides visual spatial cues that aid memory.', correct: true, explain: 'Matches "spatial landmarks such as where a paragraph appeared on the page".' },
            { id: 'C', tag: 'Not in text', text: 'E-readers deliberately remove chapter headings during academic study.', correct: false, explain: 'Not mentioned.' },
            { id: 'D', tag: 'Contradicted', text: 'Students read printed fiction much faster than short online news.', correct: false, explain: 'Text says both formats yield almost identical comprehension for light fiction.' }
          ]
        },
        {
          id: 'lmcqs-3',
          title: 'Urban Beehives & Wild Pollinators',
          difficulty: 'Standard',
          topic: 'Ecology',
          questionType: 'Inference',
          tip: 'Watch for the surprising side effect raised by ecologists after the popular trend.',
          transcript: 'Rooftop beekeeping has become a fashionable symbol of corporate sustainability across major cities. However, urban ecologists increasingly point out an unintended side effect: domestic honeybees are super-generalists that consume huge volumes of nectar, outcompeting rarer native bumblebees and solitary bees when floral patches are scarce. Cities eager to support genuine biodiversity should therefore plant richer native flower corridors before adding more managed hives.',
          question: 'What is the speaker’s attitude toward installing more rooftop honeybee hives?',
          options: [
            { id: 'A', tag: 'Opposite', text: 'Unreservedly enthusiastic because honeybees rescue every wild species.', correct: false, explain: 'Opposite — honeybees can outcompete rarer wild bees.' },
            { id: 'B', tag: 'Supported', text: 'Cautious, arguing that cities should expand native flowers first.', correct: true, explain: 'Directly matches the final sentence recommending native flower corridors first.' },
            { id: 'C', tag: 'Too extreme', text: 'Calling for immediate demolition of all corporate rooftop gardens.', correct: false, explain: 'Too extreme; gardens aren’t targeted for demolition.' },
            { id: 'D', tag: 'Not in text', text: 'Focused entirely on increasing supermarket honey exports.', correct: false, explain: 'Not mentioned.' }
          ]
        },
        {
          id: 'lmcqs-4',
          title: 'Handwritten vs Typed Notes',
          difficulty: 'Challenge',
          topic: 'Education',
          questionType: 'Main Finding',
          tip: 'Distinguish verbatim volume (typing) from deeper conceptual synthesis (handwriting).',
          transcript: 'Laptop users routinely record far more words during university lectures than peers writing with pen and paper. Yet subsequent exams testing conceptual understanding reveal a consistent reversal: handwritten note-takers outperform typists because slower writing forces them to filter, condense, and rephrase ideas in real time instead of transcribing sentences mechanically. Typing excels mainly when students need exact factual quotes or rapid reference lists.',
          question: 'Why did handwritten note-takers often score higher on conceptual exams?',
          options: [
            { id: 'A', tag: 'Contradicted', text: 'They captured twice as many verbatim sentences as laptop users.', correct: false, explain: 'Opposite: laptop users recorded more words.' },
            { id: 'B', tag: 'Supported', text: 'The slower pace forced them to process and summarise concepts actively.', correct: true, explain: 'Matches "filter, condense, and rephrase ideas in real time".' },
            { id: 'C', tag: 'Not in text', text: 'Professors awarded extra credit for neat cursive handwriting.', correct: false, explain: 'Not mentioned.' },
            { id: 'D', tag: 'Not in text', text: 'Laptop batteries routinely failed before the end of every exam.', correct: false, explain: 'Not mentioned.' }
          ]
        }
      ],
      smw: [
        {
          id: 'smw-1',
          title: 'University Library Hours',
          difficulty: 'Core',
          topic: 'Campus Life',
          tip: 'Check the exact word right before the beep ("until") — it restricts grammar and meaning immediately.',
          spokenPrefix: 'During the final examination period, demand for quiet study desks increases sharply across campus. Last semester, several students complained that the library closed too early to accommodate late-evening revision. In response, the university administration has decided to extend opening hours until',
          beepedEnding: 'midnight.',
          options: [
            { id: 'A', tag: 'Supported', text: 'midnight', correct: true, explain: 'Logically addresses complaints about closing too early for late-evening revision.' },
            { id: 'B', tag: 'Illogical', text: 'breakfast', correct: false, explain: 'Illogical ending for "extend opening hours until…".' },
            { id: 'C', tag: 'Grammar mismatch', text: 'last year', correct: false, explain: 'Grammatically and temporally impossible.' },
            { id: 'D', tag: 'Wrong category', text: 'the café', correct: false, explain: 'Wrong category — "until" requires a time, not a place.' }
          ]
        },
        {
          id: 'smw-2',
          title: 'Coral Reef Protection',
          difficulty: 'Core',
          topic: 'Marine Biology',
          tip: 'Look for contrast markers ("However, when heatwaves strike repeatedly…").',
          spokenPrefix: 'Rising ocean temperatures force coral reefs to expel the colourful algae living inside their tissues, turning healthy reefs stark white. If waters cool quickly enough, some corals can regain their algae and recover. However, when marine heatwaves strike repeatedly with little time between events, the damaged reefs often struggle to',
          beepedEnding: 'survive.',
          options: [
            { id: 'A', tag: 'Wrong tone', text: 'celebrate', correct: false, explain: 'Wrong tone and meaning for biological organisms.' },
            { id: 'B', tag: 'Supported', text: 'survive', correct: true, explain: 'Matches the contrast between recovery when cooling happens vs repeated damage.' },
            { id: 'C', tag: 'Opposite', text: 'freeze', correct: false, explain: 'Opposite of marine heatwaves.' },
            { id: 'D', tag: 'Illogical', text: 'migrate quickly', correct: false, explain: 'Not supported by context; reefs are fixed structures.' }
          ]
        },
        {
          id: 'smw-3',
          title: 'Team Communication',
          difficulty: 'Standard',
          topic: 'Workplace',
          tip: 'Match the solution to the exact missing ingredient named in the previous sentence (vocal tone + facial expression).',
          spokenPrefix: 'Remote teams frequently rely on instant messaging to keep projects moving quickly. While short updates work well for routine scheduling, complex disagreements rarely resolve smoothly through text alone because written messages strip away vocal tone and facial expression. For sensitive discussions, managers should therefore switch promptly to a',
          beepedEnding: 'video call.',
          options: [
            { id: 'A', tag: 'Still text', text: 'longer memo', correct: false, explain: 'Still text-only, ignoring the problem of missing tone and expressions.' },
            { id: 'B', tag: 'Supported', text: 'video call', correct: true, explain: 'Restores both vocal tone and facial expressions, solving the exact drawback mentioned.' },
            { id: 'C', tag: 'Off-topic', text: 'public spreadsheet', correct: false, explain: 'Does not address sensitive interpersonal discussions.' },
            { id: 'D', tag: 'Opposite', text: 'silent inbox', correct: false, explain: 'Avoids communication entirely.' }
          ]
        },
        {
          id: 'smw-4',
          title: 'Museum Audio Guides',
          difficulty: 'Standard',
          topic: 'Culture',
          tip: 'Spot the cause-effect link between cluttered wall plaques and portable visitor tools.',
          spokenPrefix: 'Curators often struggle to fit historical context onto tiny wall labels without turning art galleries into walls of cramped text. To preserve calm visual spaces while still satisfying curious guests who want deeper stories behind each painting, many museums now offer optional',
          beepedEnding: 'audio guides.',
          options: [
            { id: 'A', tag: 'Supported', text: 'audio guides', correct: true, explain: 'Supplies rich stories without crowding gallery walls with printed text.' },
            { id: 'B', tag: 'Contradicted', text: 'taller billboards', correct: false, explain: 'Worsens visual clutter, opposite of curators’ goal.' },
            { id: 'C', tag: 'Off-topic', text: 'parking permits', correct: false, explain: 'Unrelated to gallery interpretation.' },
            { id: 'D', tag: 'Wrong tone', text: 'curtain closures', correct: false, explain: 'Hides art instead of explaining it.' }
          ]
        },
        {
          id: 'smw-5',
          title: 'Supply Chain Resilience',
          difficulty: 'Challenge',
          topic: 'Business',
          tip: 'Catch the contrast between relying on one distant factory versus diversifying across multiple regions.',
          spokenPrefix: 'For decades, manufacturers trimmed warehouse costs by ordering vital microchips from a single low-cost overseas supplier. When sudden port closures halted shipments for weeks, production lines ground to a halt worldwide. To reduce exposure to future shocks, executives are now diversifying orders across several',
          beepedEnding: 'regional suppliers.',
          options: [
            { id: 'A', tag: 'Opposite', text: 'locked warehouses', correct: false, explain: 'Does not solve single-source disruption.' },
            { id: 'B', tag: 'Wrong category', text: 'holiday posters', correct: false, explain: 'Completely unrelated.' },
            { id: 'C', tag: 'Supported', text: 'regional suppliers', correct: true, explain: 'Directly reverses the single-supplier vulnerability described earlier.' },
            { id: 'D', tag: 'Illogical', text: 'cancelled designs', correct: false, explain: 'Abandons products instead of securing supply.' }
          ]
        }
      ],
      wfd: [
        { text: 'The university will provide additional funding for research projects next semester.', difficulty: 'Core', topic: 'Education', watch: 'additional · research · semester' },
        { text: 'Students must read the instructions carefully before attempting the exam.', difficulty: 'Core', topic: 'Education', watch: 'instructions · carefully · attempting' },
        { text: 'A highly educated workforce generates significantly higher economic output.', difficulty: 'Core', topic: 'Economics', watch: 'generates · significantly · economic' },
        { text: 'All library materials must be returned before the end of the academic term.', difficulty: 'Core', topic: 'Campus', watch: 'materials · returned · academic' },
        { text: 'Traffic congestion usually worsens during wet winter mornings.', difficulty: 'Core', topic: 'Transport', watch: 'congestion · worsens · mornings' },
        { text: 'The government has implemented a range of measures to address rising unemployment.', difficulty: 'Standard', topic: 'Policy', watch: 'government · implemented · unemployment' },
        { text: 'Environmental factors play a significant role in determining long-term outcomes.', difficulty: 'Standard', topic: 'Environment', watch: 'Environmental · determining · outcomes' },
        { text: 'The development of renewable energy has accelerated significantly in recent years.', difficulty: 'Standard', topic: 'Energy', watch: 'development · accelerated · significantly' },
        { text: 'Recent studies have demonstrated a clear link between diet and health outcomes.', difficulty: 'Standard', topic: 'Health', watch: 'demonstrated · between · outcomes' },
        { text: 'Effective communication skills are essential for collaborating across international teams.', difficulty: 'Standard', topic: 'Workplace', watch: 'communication · essential · collaborating' },
        { text: 'Public transport networks require consistent investment to maintain reliable services.', difficulty: 'Standard', topic: 'Urban', watch: 'consistent · investment · reliable' },
        { text: 'The final assignment should be submitted online prior to Friday afternoon.', difficulty: 'Standard', topic: 'Education', watch: 'assignment · submitted · Friday' },
        { text: 'Scientists continue to examine how ocean currents influence regional climate patterns.', difficulty: 'Standard', topic: 'Science', watch: 'examine · influence · patterns' },
        { text: 'Adequate sleep improves memory consolidation and supports academic performance.', difficulty: 'Standard', topic: 'Health', watch: 'Adequate · consolidation · performance' },
        { text: 'Independent researchers must disclose any potential conflicts of financial interest.', difficulty: 'Challenge', topic: 'Research', watch: 'Independent · disclose · conflicts' },
        { text: 'Technological innovation frequently creates unpredictable challenges for traditional regulatory frameworks.', difficulty: 'Challenge', topic: 'Technology', watch: 'innovation · unpredictable · regulatory' },
        { text: 'Collaborative laboratory experiments require precise documentation and transparent peer review.', difficulty: 'Challenge', topic: 'Science', watch: 'Collaborative · documentation · transparent' },
        { text: 'Sustainable agricultural practices preserve soil fertility while reducing chemical contamination.', difficulty: 'Challenge', topic: 'Agriculture', watch: 'Sustainable · fertility · contamination' },
        { text: 'Participants are reminded to silence electronic devices before entering the auditorium.', difficulty: 'Challenge', topic: 'Campus', watch: 'Participants · electronic · auditorium' },
        { text: 'Global supply chains depend heavily on accurate forecasting and resilient infrastructure.', difficulty: 'Challenge', topic: 'Economics', watch: 'forecasting · resilient · infrastructure' }
      ]
    },

    writing: {
      swt: [
        {
          id: 'swt-1',
          title: 'Public Libraries in the Digital Age',
          difficulty: 'Core',
          topic: 'Society',
          tip: 'Join main idea + transformation + policy recommendation using "Although..., ... and therefore...". Never exceed 1 full stop.',
          passage: 'When high-speed internet and e-books first became widespread, many commentators predicted that public libraries would quickly vanish. Yet visitor figures across numerous cities tell a remarkably different story. While borrowing of physical novels has levelled off, overall foot traffic has climbed because libraries have reinvented themselves as accessible civic hubs. Today, branches provide free internet terminals for job seekers, quiet workspaces for remote employees, language classes for recent immigrants, and after-school coding workshops for teenagers. Crucially, unlike commercial cafés or coworking spaces, libraries welcome every resident regardless of income. Nevertheless, municipal budget cuts threaten evening opening hours and specialist staff positions just as social demand for these shared spaces continues to grow. Advocates argue that governments must treat modern libraries as vital community infrastructure worthy of stable long-term funding.',
          keyTerms: ['librar', 'digital', 'hub', 'community', 'free', 'income', 'budget', 'funding', 'infrastructure'],
          breakdown: 'Concession ("Although digital technology was expected…") + Core Shift ("they have thrived as inclusive community hubs…") + Conclusion ("and therefore deserve stable funding…")',
          model: 'Although digital technology was expected to make public libraries obsolete, the passage argues that they have thrived by transforming into inclusive community hubs offering free technology access, education, and workspaces, and therefore deserve stable government funding despite growing municipal budget pressures.'
        },
        {
          id: 'swt-2',
          title: 'Night-Time Light Pollution',
          difficulty: 'Core',
          topic: 'Environment',
          tip: 'Aim for 35–50 words — long enough for key facts, short enough to avoid grammatical drift.',
          passage: 'Artificial street and billboard lighting has made modern cities safer for late-night travel and extended commercial activity well past sunset. However, ecologists warn that unchecked skyglow carries hidden biological consequences for both wildlife and human health. Nocturnal insects circle streetlights until exhausted, weakening pollination networks, while migrating birds frequently become disoriented by illuminated skyscrapers. In people, prolonged exposure to bright blue-tinted light late at night disrupts circadian rhythms and reduces sleep quality. Fortunately, light pollution is one of the easiest environmental pressures to reverse. Simple upgrades—such as downward-shielded fixtures, warmer lamp temperatures, and motion-activated dimming—allow municipalities to maintain pedestrian safety while sharply reducing wasted electricity and restoring darker night skies.',
          keyTerms: ['light', 'pollution', 'wildlife', 'bird', 'sleep', 'circadian', 'shield', 'warm', 'safety', 'energy'],
          breakdown: 'Balance ("While artificial night lighting supports safety…") + Problem ("excessive skyglow harms wildlife and sleep") + Fix ("noting that simple upgrades… reverse these effects")',
          model: 'While artificial night lighting supports urban safety and commerce, the passage argues that excessive skyglow harms wildlife navigation and human sleep, noting that simple upgrades such as shielded warmer fixtures can easily cut wasted energy and reverse these effects.'
        },
        {
          id: 'swt-3',
          title: 'Four-Day Workweek Trials',
          difficulty: 'Standard',
          topic: 'Workplace',
          tip: 'Include the caveat (hospitals/retail) — leaving out the limitation lowers Content.',
          passage: 'Several organisations across Europe and Oceania have piloted a four-day workweek in which employees retain full pay while reducing scheduled hours by twenty percent. Rather than simply compressing five days of meetings into longer shifts, participating firms eliminated redundant status calls, adopted shared task boards, and protected uninterrupted focus blocks. Surveys conducted after six months revealed lower staff burnout, reduced sick leave, and noticeably higher applicant interest—all while overall revenue remained steady or rose slightly. Researchers caution, however, that office-based results may not transfer easily to hospitals, schools, and retail stores that require continuous staffing throughout the week. As a result, economists recommend flexible sector-specific trials before considering broad national mandates.',
          keyTerms: ['four-day', 'work', 'pay', 'burnout', 'revenue', 'hospital', 'retail', 'flexible', 'trial'],
          breakdown: 'Result ("Although trials lowered burnout while maintaining revenue…") + Limitation ("continuous-staffing sectors face challenges") + Advice ("recommending flexible experiments…")',
          model: 'Although trials of a full-pay four-day workweek lowered employee burnout while maintaining revenue in office settings, the passage notes that continuous-staffing sectors face greater challenges, recommending flexible industry-specific experiments rather than blanket national legislation.'
        },
        {
          id: 'swt-4',
          title: 'Micro-Credentials vs Degrees',
          difficulty: 'Standard',
          topic: 'Education',
          tip: 'Avoid copying 5-word chunks verbatim; substitute nouns like "certificates" → "targeted digital credentials".',
          passage: 'Fast-changing industries such as data analytics, cybersecurity, and renewable engineering increasingly struggle to wait three or four years for university graduates to update outdated curricula. In response, employers and colleges have collaborated on short, industry-verified micro-credentials that certify a single practical skill within weeks. Supporters praise these modular courses for lowering tuition debt and allowing working adults to upskill without leaving employment. Nevertheless, recruitment specialists note that short certificates rarely teach the broad critical thinking, research literacy, and collaborative judgement developed over a traditional degree. Most analysts therefore envision a hybrid future in which professionals earn one foundational degree early on and layer focused certificates throughout their careers.',
          keyTerms: ['micro-credential', 'degree', 'skill', 'employer', 'adult', 'critical', 'hybrid', 'career'],
          breakdown: 'Benefit ("While short micro-credentials offer affordable, targeted upskilling…") + Gap ("they cannot replace the broader judgement of a degree") + Outlook ("hybrid lifelong pathway")',
          model: 'While short micro-credentials help working adults quickly and affordably acquire specialised industry skills, the passage explains that they do not fully replace the broader critical thinking built during university degrees, concluding that combining both formats across a career is most effective.'
        },
        {
          id: 'swt-5',
          title: 'Urban Green Roofs & Stormwater',
          difficulty: 'Challenge',
          topic: 'Architecture',
          tip: 'Keep verbs tight and avoid semicolons — join secondary clauses with participial phrases like "reducing…" or "while requiring…".',
          passage: 'Covering flat commercial rooftops with soil and hardy low-growing plants is gaining popularity across densely built cities. These living green roofs insulate offices against summer heat, trap airborne dust, and absorb a substantial portion of sudden rainfall before it floods ageing underground sewers. Developers also report that green surfaces protect waterproof membranes from harsh ultraviolet degradation, doubling typical roof lifespans. Still, structural engineers emphasise that older buildings often lack the load-bearing strength required to support saturated wet soil and maintenance crews. Consequently, municipal incentive schemes yield the strongest returns when targeted at newly constructed complexes and reinforced public facilities.',
          keyTerms: ['green roof', 'insulate', 'rainfall', 'flood', 'lifespan', 'older', 'load', 'weight', 'incentive'],
          breakdown: 'Benefits ("Although green roofs insulate buildings, absorb stormwater, and extend roof lifespans…") + Constraint ("older structures may lack load-bearing capacity") + Policy ("target incentives at new buildings")',
          model: 'Although living green roofs insulate urban buildings, absorb heavy rainfall, and double waterproof membrane lifespans, the passage warns that older structures often cannot carry wet soil loads, recommending that city incentives focus primarily on new or reinforced buildings.'
        }
      ],
      we: [
        {
          id: 'we-1',
          difficulty: 'Core',
          topic: 'Education',
          type: 'Discuss Both Views',
          prompt: 'Some people believe that university education should be free for all students. Others disagree, arguing that students should pay for their tuition. Discuss both views and give your opinion.',
          plan: [
            'Intro (45w): Frame rising tuition debate + clear thesis favouring free tuition for qualified students',
            'Body 1 (75w): Equality of opportunity + low-income access to professions + social mobility evidence',
            'Body 2 (70w): Acknowledge tax burden counterargument + rebut via higher lifetime output & tax revenue',
            'Conclusion (40w): Restate thesis + call for sustainable public funding based on talent, not wealth'
          ],
          sample: `In recent years, the rising cost of university education has become a matter of considerable public debate. While some observers argue that higher education should be financed primarily by individual students, I firmly believe that university tuition should be free for all qualified learners for two compelling reasons.\n\nThe principal reason supporting this view is that free tuition promotes genuine equality of opportunity across society. When fees are abolished, capable students from low-income households are no longer prevented from pursuing medicine, engineering, or teaching simply because of financial barriers. For instance, countries that operate tuition-free public university systems consistently report stronger social mobility and wider representation in skilled professions. This clearly demonstrates that removing financial hurdles benefits both ambitious individuals and the broader community.\n\nAdmittedly, critics argue that funding universities publicly places a heavy burden on national taxpayers and tight government budgets. However, this argument overlooks the fact that a highly educated workforce generates substantially higher economic output, greater innovation, and stronger income tax revenue over subsequent decades. Although initial outlays appear steep, long-term economic evidence suggests that higher education functions as a profitable public investment rather than a mere recurring expense.\n\nIn conclusion, it is evident that tertiary education should be funded by the state to maximise social fairness and sustainable national prosperity. Governments should therefore prioritise transparent public financing so that academic talent, rather than family wealth, determines who attends university.`
        },
        {
          id: 'we-2',
          difficulty: 'Standard',
          topic: 'Technology',
          type: 'Advantages vs Disadvantages',
          prompt: 'Automation and artificial intelligence are replacing many routine jobs. Do the advantages of this development outweigh the disadvantages?',
          plan: [
            'Intro (45w): Workplace transformation + balanced thesis (advantages outweigh IF paired with retraining)',
            'Body 1 (75w): Productivity & safety gains + diagnostic software & factory robotics examples',
            'Body 2 (75w): Counter: inequality & displacement + rebut: new roles & adult education programmes',
            'Conclusion (40w): Efficiency/safety win long-term + pair tech with lifelong learning'
          ],
          sample: `In recent decades, automation and artificial intelligence have steadily reshaped workplaces across almost every major industry. Although rapid technological displacement creates genuine short-term hardship for certain groups of workers, I strongly believe that the overall advantages outweigh the disadvantages provided that societies invest meaningfully in workforce retraining.\n\nThe primary benefit of automation is a substantial gain in both economic productivity and workplace safety. Intelligent machines can perform repetitive, hazardous, or highly data-intensive tasks with far greater speed, accuracy, and consistency than human operators alone. For example, automated diagnostic software increasingly helps physicians identify subtle diseases earlier, while precision industrial robots reduce severe factory injuries. Consequently, living standards improve as essential goods and vital medical services become noticeably more affordable and reliable for ordinary households.\n\nAdmittedly, sceptics warn that accelerating job losses could widen income inequality and destabilise regions dependent on manufacturing or clerical employment. This concern deserves serious attention. Nevertheless, historical waves of innovation demonstrate that new technologies also generate unforeseen occupations in software engineering, equipment maintenance, healthcare, and creative design. While transition periods are undeniably disruptive, targeted adult education programmes and portable benefits can equip displaced employees to move confidently into emerging roles.\n\nIn conclusion, the long-term efficiency, reliability, and safety gains of automation outweigh its transitional drawbacks. Governments and employers must therefore pair technological adoption with accessible lifelong learning so that the rewards of innovation are shared equitably across society.`
        },
        {
          id: 'we-3',
          difficulty: 'Standard',
          topic: 'Transport',
          type: 'Agree or Disagree',
          prompt: 'Some argue that governments should ban private cars from city centres to reduce pollution and congestion. To what extent do you agree or disagree?',
          plan: [
            'Intro (45w): Congestion/air quality problem + largely agree with targeted exemptions',
            'Body 1 (75w): Public health & pedestrian safety + European low-emission zone outcome',
            'Body 2 (75w): Counter: outer commuters & deliveries + rebut: exemptions + expanded buses/metro',
            'Conclusion (40w): Practical step forward when paired with affordable transit'
          ],
          sample: `As metropolitan populations continue to expand rapidly, severe traffic congestion and deteriorating air quality have prompted urgent calls to ban private vehicles from city centres. While blanket prohibitions could undeniably inconvenience specific residents, I largely agree that restricting non-essential private car access is necessary to build healthier, safer, and more liveable urban districts.\n\nThe strongest argument in favour of car-free centres is the immediate improvement in public health and pedestrian safety. Exhaust emissions from idling vehicles remain a leading contributor to respiratory and cardiovascular illness, while overcrowded streets sharply raise accident risks for cyclists and schoolchildren. For instance, several European capitals that established low-emission pedestrian zones have subsequently recorded measurably cleaner air, lower noise levels, and livelier local shops as residents spend more time outdoors.\n\nAdmittedly, opponents contend that strict driving bans unfairly penalise commuters travelling from outer suburbs and small businesses that depend on regular deliveries. However, thoughtfully designed urban policies avoid unnecessary hardship by exempting emergency services, commercial delivery vans during off-peak hours, and drivers with documented mobility needs. Provided that municipal councils simultaneously expand frequent, reliable bus and metro networks, most commuters actually enjoy faster and cheaper daily journeys than they experience sitting motionless in rush-hour gridlock.\n\nIn conclusion, limiting private car entry into dense central districts represents a practical and forward-looking step toward cleaner urban environments. City authorities should combine sensible targeted exemptions with affordable public transit so that every resident benefits fairly.`
        },
        {
          id: 'we-4',
          difficulty: 'Standard',
          topic: 'Global Education',
          type: 'Opinion',
          prompt: 'Studying abroad offers valuable experience, but it can also be expensive and isolating. Should more universities expand online international exchange programmes instead?',
          plan: [
            'Intro (45w): Value vs cost of overseas study + advocate online exchanges as complement',
            'Body 1 (75w): Accessibility (visas, airfare, part-time work) + joint research/intercultural gains',
            'Body 2 (75w): Counter: less immersion/resilience + rebut: preparatory synergy rather than replacement',
            'Conclusion (40w): Support both pathways for equitable global learning'
          ],
          sample: `International education has long been admired for broadening students’ cultural perspectives and strengthening their long-term career prospects. While traditional physical study abroad remains uniquely immersive, I firmly believe that universities should actively expand online international exchange programmes as a practical complement rather than a complete replacement for overseas travel.\n\nThe most persuasive advantage of virtual exchanges is dramatically wider accessibility for diverse student populations. Physical relocation requires competitive visas, costly airfare, and substantial overseas living expenses that routinely exclude capable undergraduates from lower-income backgrounds. By collaborating online on joint research projects and live seminars with peers across different continents, students cultivate genuine intercultural communication skills, foreign-language practice, and lasting global networks without leaving their home institutions or abandoning essential part-time employment.\n\nAdmittedly, some educators argue that screen-based interaction cannot fully replicate the personal resilience gained from living independently inside an unfamiliar society. This observation holds genuine merit, since navigating daily accommodation, healthcare, and local customs abroad accelerates adaptability and deeper cultural fluency. However, framing virtual and physical exchanges as competing alternatives overlooks their combined strength; structured online collaboration can prepare students before departure while opening meaningful global exposure to thousands unable to relocate.\n\nIn conclusion, expanding online international exchange programmes makes global education far more equitable without diminishing the enduring value of travel. Universities should deliberately support both pathways so that every cohort can gain authentic cross-cultural learning experiences.`
        },
        {
          id: 'we-5',
          difficulty: 'Challenge',
          topic: 'Work & Health',
          type: 'Problem & Solution',
          prompt: 'Modern employees frequently report high stress and burnout due to constant digital connectivity after working hours. What are the main causes, and what measures can employers take to solve this?',
          plan: [
            'Intro (45w): Always-on work culture + outline causes & practical workplace remedies',
            'Body 1 (75w): Causes — smartphone notifications, blurred boundaries, fear of appearing uncommitted',
            'Body 2 (75w): Solutions — right-to-disconnect policies, delayed email scheduling, manager modelling',
            'Conclusion (40w): Cultural change protects health without harming productivity'
          ],
          sample: `Although smartphones and cloud collaboration platforms have made office work dramatically more flexible, they have also blurred the traditional boundary between professional duties and personal rest. Understanding why constant digital connectivity triggers chronic burnout is essential before organisations can introduce effective remedies.\n\nThe primary causes stem from both technological habits and unspoken workplace expectations. When employees receive chat alerts and urgent emails late at night, their nervous systems rarely shift fully into recovery mode, gradually eroding sleep quality and long-term focus. Equally damaging is the subtle pressure to reply immediately in order to appear dedicated, especially inside competitive corporate environments where managers routinely send messages during weekends and family evenings. Over months, this perpetual readiness drains motivation and drives preventable absenteeism.\n\nFortunately, employers can reverse this trend through clear operational policies rather than vague wellness slogans. First, introducing a formal right-to-disconnect standard protects staff from penalties when they mute notifications outside contracted hours. Second, enabling delayed-send scheduling ensures international teams receive messages during their own working mornings without interrupting rest. Most importantly, senior leaders must model healthy restraint themselves, because junior employees naturally mirror the habits demonstrated at the top of the hierarchy.\n\nIn conclusion, after-hours digital stress arises largely from unregulated connectivity and implicit response pressures. By pairing explicit communication boundaries with consistent leadership example, organisations can safeguard employee wellbeing while sustaining reliable long-term productivity.`
        },
        {
          id: 'we-6',
          difficulty: 'Challenge',
          topic: 'Environment',
          type: 'Agree or Disagree',
          prompt: 'Individual lifestyle changes are too small to stop climate change; only strict government regulations and corporate reform can make a meaningful difference. To what extent do you agree or disagree?',
          plan: [
            'Intro (45w): Tension between personal action & systemic policy + balanced disagreement with "only"',
            'Body 1 (75w): Acknowledge scale — energy grids, steel/aviation, industrial carbon pricing',
            'Body 2 (75w): Role of individuals — shifting consumer demand, voting power, social norms',
            'Conclusion (40w): Systemic policy + civic demand reinforce each other'
          ],
          sample: `Debates over climate responsibility frequently divide observers into two camps: those urging citizens to alter daily consumption and those insisting that only governments and major corporations possess sufficient scale. While industrial reform undoubtedly carries the largest immediate emissions impact, I disagree with the claim that individual choices are too insignificant to matter.\n\nAdmittedly, structural emissions cannot be resolved through household recycling or shorter showers alone. Power generation, heavy manufacturing, aviation, and freight shipping account for the overwhelming majority of global greenhouse gases. Without strict regulatory standards, carbon pricing, and sustained public investment in renewable grids, even the most conscientious citizen still relies on fossil-fuel infrastructure simply to heat a home or commute reliably to work. Rapid decarbonisation therefore demands binding national legislation and corporate accountability.\n\nNevertheless, dismissing personal action overlooks how public habits reshape both commercial markets and political will. When millions of households adopt energy-efficient appliances, favour plant-rich diets, or choose public transit, they send unmistakable demand signals that accelerate private investment in cleaner alternatives. Just as crucially, voters who actively practise sustainability are far more likely to support ambitious climate legislation during elections, giving policymakers the democratic mandate required to confront entrenched industrial resistance.\n\nIn conclusion, government regulation and corporate transformation remain indispensable engines of rapid emissions reduction. However, individual choices supply the cultural momentum and market pressure that make bold policy politically achievable, meaning both forces are essential together.`
        }
      ],
      email: [
        {
          id: 'email-1',
          difficulty: 'Core',
          register: 'Formal',
          title: 'Equipment Issue in Office Meeting Room',
          prompt: 'You recently booked a conference room at your workplace for an important client presentation, but the projector stopped working halfway through. Write a formal email to the Facilities Manager (Ms Patel) to: (1) explain what happened during the meeting, (2) mention the impact it had, and (3) request a check before next Friday’s follow-up meeting. (80–120 words)',
          points: ['Explain what happened with the projector', 'Describe impact on the client meeting', 'Request inspection before next Friday'],
          requiredKeywords: ['projector', 'meeting', 'presentation', 'friday'],
          sample: `Subject: Urgent Maintenance Request for Conference Room B Projector\n\nDear Ms Patel,\n\nI am writing to report a technical fault that occurred during our client presentation in Conference Room B yesterday afternoon. Approximately twenty minutes into the meeting, the ceiling projector shut down repeatedly and failed to reconnect to our laptop.\n\nUnfortunately, this interruption delayed our schedule and left our team unable to display key project figures to the visiting clients.\n\nCould your team please inspect and repair the projector before our follow-up presentation scheduled for next Friday at 10:00 a.m.? Please let me know once the room has been checked.\n\nYours sincerely,\nJordan Mehta`
        },
        {
          id: 'email-2',
          difficulty: 'Core',
          register: 'Semi-formal',
          title: 'Rescheduling a Group Project Session',
          prompt: 'You are working on a community event with a colleague named David. You have a family appointment that conflicts with tomorrow evening’s planning session. Write a semi-formal email to David to: (1) apologise for the short notice, (2) explain why you cannot attend, and (3) suggest two alternative times to meet. (80–120 words)',
          points: ['Apologise for short notice', 'Explain the family appointment conflict', 'Suggest two concrete alternative times'],
          requiredKeywords: ['sorry / apologise', 'appointment', 'thursday', 'saturday'],
          sample: `Subject: Rescheduling Tomorrow’s Event Planning Session\n\nHi David,\n\nI am very sorry for the short notice, but I will not be able to attend our community event planning session tomorrow evening. An urgent family medical appointment has just come up, and I need to accompany my father to the clinic.\n\nCould we move the meeting to either Thursday at 6:00 p.m. or Saturday morning at 10:00 a.m.? I will share the updated vendor list beforehand so we can keep everything on track.\n\nPlease let me know which option suits you best.\n\nKind regards,\nSamira Rai`
        },
        {
          id: 'email-3',
          difficulty: 'Standard',
          register: 'Formal',
          title: 'Requesting Feedback on a Rejected Application',
          prompt: 'You applied for a volunteer coordinator position at a local museum but received a rejection email without comments. Write a formal email to the Hiring Manager (Mr Dawson) to: (1) thank him for considering your application, (2) politely ask for brief feedback on areas to improve, and (3) express interest in future openings. (80–120 words)',
          points: ['Thank him for consideration', 'Ask politely for constructive feedback', 'Express interest in future roles'],
          requiredKeywords: ['thank', 'feedback', 'improve', 'future'],
          sample: `Subject: Request for Feedback on Volunteer Coordinator Application\n\nDear Mr Dawson,\n\nThank you very much for considering my application for the Volunteer Coordinator role at the City Museum and for informing me of your decision promptly.\n\nAlthough I am disappointed not to move forward this time, I would greatly appreciate brief feedback regarding any skills or experience I could improve for similar roles.\n\nPlease keep my details on file should any future openings become available, as I remain deeply enthusiastic about supporting your educational programmes.\n\nYours sincerely,\nPriya Sharma`
        },
        {
          id: 'email-4',
          difficulty: 'Standard',
          register: 'Semi-formal',
          title: 'Borrowing Notes After Missing a Workshop',
          prompt: 'You missed a mandatory workplace safety workshop yesterday because your morning train was cancelled due to storms. Write a semi-formal email to your teammate (Elena) to: (1) explain why you missed the session, (2) ask to borrow her notes or slides, and (3) offer to buy her coffee to discuss any key changes. (80–120 words)',
          points: ['Explain the cancelled train', 'Ask for notes or slides', 'Offer a quick catch-up / coffee'],
          requiredKeywords: ['train', 'workshop', 'notes / slides', 'coffee'],
          sample: `Subject: Notes from Yesterday’s Safety Workshop\n\nHi Elena,\n\nI hope you are having a good week. Unfortunately, I missed yesterday’s mandatory safety workshop because my morning train was cancelled during the storm, and I could not arrive before registration closed.\n\nCould I possibly borrow your notes or the presentation slides so I can catch up before Friday’s checklist update?\n\nI would gladly buy you a coffee tomorrow afternoon so we can briefly review any key policy changes together. Thank you so much for your help!\n\nKind regards,\nRohan Thapa`
        }
      ]
    },

    speaking: {
      ra: [
        {
          id: 'ra-1',
          title: 'Urban Sustainability',
          difficulty: 'Core',
          topic: 'Urban Planning',
          text: 'The rapid expansion of urban centres has led to significant environmental challenges, including increased air pollution and the loss of natural habitats. To mitigate these effects, city planners must prioritise sustainable infrastructure and green spaces, ensuring a healthier living environment for future generations.',
          phrased: 'The **rapid expansion** of **urban centres** / has led to **significant** environmental **challenges**, / including **increased air pollution** / and the **loss** of natural **habitats**. // To **mitigate** these effects, / **city planners** must prioritise / **sustainable infrastructure** and **green spaces**, / ensuring a **healthier** living environment / for **future generations**.'
        },
        {
          id: 'ra-2',
          title: 'Coral Reef Ecosystems',
          difficulty: 'Core',
          topic: 'Marine Science',
          text: 'Although coral reefs cover less than one percent of the ocean floor, they support roughly a quarter of all known marine species. Rising sea temperatures threaten these fragile ecosystems, prompting marine biologists worldwide to develop heat-tolerant coral nurseries aimed at accelerating natural reef recovery.',
          phrased: 'Although **coral reefs** / cover **less than one percent** of the **ocean floor**, / they support **roughly a quarter** / of all known **marine species**. // **Rising sea temperatures** / **threaten** these **fragile ecosystems**, / prompting **marine biologists** worldwide / to develop **heat-tolerant coral nurseries** / aimed at **accelerating** natural reef **recovery**.'
        },
        {
          id: 'ra-3',
          title: 'The Power of Bilingualism',
          difficulty: 'Standard',
          topic: 'Neuroscience',
          text: 'Recent cognitive studies suggest that speaking two or more languages regularly strengthens executive control in the brain. Bilingual individuals often switch between competing tasks more efficiently and maintain sharper mental flexibility in later adulthood than peers who speak only a single language.',
          phrased: '**Recent cognitive studies** suggest / that speaking **two or more languages** regularly / **strengthens executive control** in the brain. // **Bilingual individuals** / often **switch** between competing tasks / more **efficiently** / and maintain **sharper mental flexibility** in later adulthood / than peers who speak only a **single language**.'
        },
        {
          id: 'ra-4',
          title: 'History of Cartography',
          difficulty: 'Standard',
          topic: 'History',
          text: 'Before satellite imagery revolutionised geography, cartographers relied on compass bearings, astronomical observations, and painstaking field surveys to draft national maps. Despite their technological limitations, many nineteenth-century coastal charts achieved remarkable precision and remain valuable reference tools for modern historians.',
          phrased: 'Before **satellite imagery** revolutionised **geography**, / **cartographers** relied on **compass bearings**, / **astronomical observations**, / and **painstaking field surveys** / to draft **national maps**. // Despite their **technological limitations**, / many **nineteenth-century coastal charts** / achieved **remarkable precision** / and remain **valuable reference tools** / for **modern historians**.'
        },
        {
          id: 'ra-5',
          title: 'Renewable Microgrids',
          difficulty: 'Standard',
          topic: 'Energy',
          text: 'Isolated island communities historically depended on expensive diesel generators fuelled by imported oil shipments. Today, decentralised microgrids combining rooftop solar panels with lithium battery banks provide cleaner, quieter electricity while protecting local clinics and schools from sudden fuel price shocks.',
          phrased: '**Isolated island communities** / historically depended on **expensive diesel generators** / fuelled by **imported oil shipments**. // Today, **decentralised microgrids** / combining **rooftop solar panels** with **lithium battery banks** / provide **cleaner, quieter electricity** / while protecting **local clinics and schools** / from sudden **fuel price shocks**.'
        },
        {
          id: 'ra-6',
          title: 'Archaeology and Remote Sensing',
          difficulty: 'Challenge',
          topic: 'Archaeology',
          text: 'Airborne laser scanning has transformed archaeological exploration beneath dense tropical canopies that once obscured ancient settlements for centuries. By measuring tiny variations in ground elevation across thousands of square kilometres, researchers can map buried roadways, reservoirs, and defensive walls without disturbing fragile vegetation.',
          phrased: '**Airborne laser scanning** / has transformed **archaeological exploration** / beneath **dense tropical canopies** / that once obscured **ancient settlements** for centuries. // By measuring **tiny variations** in ground **elevation** / across **thousands of square kilometres**, / researchers can map **buried roadways**, **reservoirs**, and **defensive walls** / without **disturbing** fragile **vegetation**.'
        },
        {
          id: 'ra-7',
          title: 'Behavioural Nudges in Public Policy',
          difficulty: 'Challenge',
          topic: 'Economics',
          text: 'Governments seeking to improve public savings or organ donation rates increasingly supplement traditional mandates with subtle behavioural nudges. Simply revising default enrolment forms preserves citizens’ freedom to opt out while overcoming procrastination and dramatically raising overall participation across diverse demographic groups.',
          phrased: '**Governments** seeking to improve / **public savings** or **organ donation rates** / increasingly supplement **traditional mandates** / with subtle **behavioural nudges**. // Simply revising **default enrolment forms** / preserves citizens’ **freedom to opt out** / while overcoming **procrastination** / and **dramatically raising** overall **participation** / across diverse **demographic groups**.'
        },
        {
          id: 'ra-8',
          title: 'Acoustics of Concert Halls',
          difficulty: 'Challenge',
          topic: 'Architecture',
          text: 'Designing a world-class concert hall demands far more than visual elegance and comfortable seating. Acoustic engineers carefully sculpt curved wall diffusers, angled ceiling reflectors, and porous upholstery so that delicate string notes reach distant balcony listeners with warmth, clarity, and balanced reverberation.',
          phrased: 'Designing a **world-class concert hall** / demands far more than **visual elegance** / and **comfortable seating**. // **Acoustic engineers** carefully sculpt / **curved wall diffusers**, / **angled ceiling reflectors**, / and **porous upholstery** / so that delicate **string notes** / reach **distant balcony listeners** / with **warmth, clarity**, and **balanced reverberation**.'
        }
      ],
      rs: [
        { text: 'The final thesis draft must be submitted before Friday afternoon.', difficulty: 'Core', chunks: ['The final thesis draft', 'must be submitted', 'before Friday afternoon.'] },
        { text: 'Please bring your student identification card to the examination hall.', difficulty: 'Core', chunks: ['Please bring', 'your student identification card', 'to the examination hall.'] },
        { text: 'Traffic congestion usually worsens during wet winter mornings.', difficulty: 'Core', chunks: ['Traffic congestion', 'usually worsens', 'during wet winter mornings.'] },
        { text: 'Library resources are accessible online throughout the academic year.', difficulty: 'Core', chunks: ['Library resources', 'are accessible online', 'throughout the academic year.'] },
        { text: 'Our department will host a guest lecture on renewable energy tomorrow.', difficulty: 'Core', chunks: ['Our department will host', 'a guest lecture', 'on renewable energy tomorrow.'] },
        { text: 'Several researchers questioned the accuracy of the initial survey results.', difficulty: 'Standard', chunks: ['Several researchers questioned', 'the accuracy of', 'the initial survey results.'] },
        { text: 'Students wishing to defer their exams should contact the faculty office.', difficulty: 'Standard', chunks: ['Students wishing to defer', 'their exams should contact', 'the faculty office.'] },
        { text: 'The workshop introduces practical methods for analysing qualitative data.', difficulty: 'Standard', chunks: ['The workshop introduces', 'practical methods for', 'analysing qualitative data.'] },
        { text: 'Regular physical exercise significantly lowers stress levels during exam periods.', difficulty: 'Standard', chunks: ['Regular physical exercise', 'significantly lowers stress levels', 'during exam periods.'] },
        { text: 'Most undergraduate courses require strong writing skills and independent research.', difficulty: 'Standard', chunks: ['Most undergraduate courses', 'require strong writing skills', 'and independent research.'] },
        { text: 'The archaeological team uncovered ceramic fragments dating back three thousand years.', difficulty: 'Challenge', chunks: ['The archaeological team uncovered', 'ceramic fragments dating back', 'three thousand years.'] },
        { text: 'Please remember to verify every statistical reference prior to printing your final report.', difficulty: 'Challenge', chunks: ['Please remember to verify', 'every statistical reference', 'prior to printing your final report.'] },
        { text: 'All laboratory participants must wear protective goggles while handling volatile chemical solutions.', difficulty: 'Challenge', chunks: ['All laboratory participants', 'must wear protective goggles', 'while handling volatile chemical solutions.'] },
        { text: 'Economic analysts cautioned that rising inflation could reduce household spending throughout autumn.', difficulty: 'Challenge', chunks: ['Economic analysts cautioned', 'that rising inflation could reduce', 'household spending throughout autumn.'] }
      ],
      di: [
        {
          id: 'di-1',
          title: 'Household Energy Use (Grouped Bar Chart)',
          difficulty: 'Core',
          topic: 'Bar Chart',
          svg: `<svg viewBox="0 0 600 280" style="width:100%;height:auto;display:block;background:#fff;border:1px solid #e2e8f0;border-radius:10px;font-family:'Plus Jakarta Sans',sans-serif;" role="img" aria-label="Grouped bar chart comparing household energy use in 2015 and 2024">
            <rect x="0" y="0" width="600" height="280" rx="10" fill="#ffffff"/>
            <text x="300" y="26" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">Household Energy Use by Category (% share, 2015 vs 2024)</text>
            <rect x="200" y="40" width="12" height="12" rx="2" fill="#94a3b8"/>
            <text x="218" y="50" font-size="11" font-weight="600" fill="#334155">2015</text>
            <rect x="280" y="40" width="12" height="12" rx="2" fill="#2563eb"/>
            <text x="298" y="50" font-size="11" font-weight="600" fill="#334155">2024</text>
            <line x1="65" y1="225" x2="560" y2="225" stroke="#334155" stroke-width="1.2"/>
            <line x1="65" y1="185" x2="560" y2="185" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="65" y1="145" x2="560" y2="145" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="65" y1="105" x2="560" y2="105" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="65" y1="65" x2="560" y2="65" stroke="#e2e8f0" stroke-width="1"/>
            <text x="56" y="229" text-anchor="end" font-size="10.5" fill="#475569">0%</text>
            <text x="56" y="189" text-anchor="end" font-size="10.5" fill="#475569">15%</text>
            <text x="56" y="149" text-anchor="end" font-size="10.5" fill="#475569">30%</text>
            <text x="56" y="109" text-anchor="end" font-size="10.5" fill="#475569">45%</text>
            <text x="56" y="69" text-anchor="end" font-size="10.5" fill="#475569">60%</text>
            <rect x="92" y="92" width="32" height="133" rx="3" fill="#94a3b8"/>
            <text x="108" y="86" text-anchor="middle" font-size="10" font-weight="700" fill="#475569">50%</text>
            <rect x="128" y="124" width="32" height="101" rx="3" fill="#2563eb"/>
            <text x="144" y="118" text-anchor="middle" font-size="10" font-weight="700" fill="#1d4ed8">38%</text>
            <text x="126" y="246" text-anchor="middle" font-size="11.5" font-weight="600" fill="#1e293b">Heating</text>
            <rect x="214" y="193" width="32" height="32" rx="3" fill="#94a3b8"/>
            <text x="230" y="187" text-anchor="middle" font-size="10" font-weight="700" fill="#475569">12%</text>
            <rect x="250" y="161" width="32" height="64" rx="3" fill="#2563eb"/>
            <text x="266" y="155" text-anchor="middle" font-size="10" font-weight="700" fill="#1d4ed8">24%</text>
            <text x="248" y="246" text-anchor="middle" font-size="11.5" font-weight="600" fill="#1e293b">Cooling</text>
            <rect x="336" y="166" width="32" height="59" rx="3" fill="#94a3b8"/>
            <text x="352" y="160" text-anchor="middle" font-size="10" font-weight="700" fill="#475569">22%</text>
            <rect x="372" y="150" width="32" height="75" rx="3" fill="#2563eb"/>
            <text x="388" y="144" text-anchor="middle" font-size="10" font-weight="700" fill="#1d4ed8">28%</text>
            <text x="370" y="246" text-anchor="middle" font-size="11.5" font-weight="600" fill="#1e293b">Appliances</text>
            <rect x="458" y="182" width="32" height="43" rx="3" fill="#94a3b8"/>
            <text x="474" y="176" text-anchor="middle" font-size="10" font-weight="700" fill="#475569">16%</text>
            <rect x="494" y="198" width="32" height="27" rx="3" fill="#2563eb"/>
            <text x="510" y="192" text-anchor="middle" font-size="10" font-weight="700" fill="#1d4ed8">10%</text>
            <text x="492" y="246" text-anchor="middle" font-size="11.5" font-weight="600" fill="#1e293b">Lighting</text>
          </svg>`,
          checklist: [
            'Introduce the bar chart (household energy share in 2015 vs 2024)',
            'Mention the highest category: Heating (50% down to 38%)',
            'Highlight the biggest rise: Cooling doubled from 12% to 24%',
            'Note the lowest category in 2024: Lighting (16% down to 10%)',
            'Wrap up with a short conclusion sentence'
          ],
          model: 'The bar chart illustrates the percentage share of household energy used across four categories in 2015 and 2024. Overall, heating remained the largest category in both years, although its share declined significantly while cooling and appliances grew. Notably, heating fell from 50 percent in 2015 to 38 percent in 2024. In contrast, cooling doubled from 12 percent to 24 percent, and appliances rose modestly from 22 to 28 percent. Lighting recorded the smallest figure in 2024, dropping from 16 percent to 10 percent. In conclusion, household energy consumption shifted noticeably away from heating and lighting toward cooling and appliances.'
        },
        {
          id: 'di-2',
          title: 'Daily Commute Mode Share (Line Graph)',
          difficulty: 'Core',
          topic: 'Line Graph',
          svg: `<svg viewBox="0 0 600 280" style="width:100%;height:auto;display:block;background:#fff;border:1px solid #e2e8f0;border-radius:10px;font-family:'Plus Jakarta Sans',sans-serif;" role="img" aria-label="Line graph showing daily commute modes from 2010 to 2025">
            <rect x="0" y="0" width="600" height="280" rx="10" fill="#ffffff"/>
            <text x="300" y="26" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">Daily Commute Mode Share in Metro Area (2010–2025)</text>
            <line x1="120" y1="45" x2="144" y2="45" stroke="#0f172a" stroke-width="2.5"/><text x="150" y="49" font-size="11" font-weight="600" fill="#334155">Private Car</text>
            <line x1="250" y1="45" x2="274" y2="45" stroke="#2563eb" stroke-width="2.5"/><text x="280" y="49" font-size="11" font-weight="600" fill="#334155">Public Transit</text>
            <line x1="395" y1="45" x2="419" y2="45" stroke="#059669" stroke-width="2.5"/><text x="425" y="49" font-size="11" font-weight="600" fill="#334155">Cycling</text>
            <line x1="65" y1="225" x2="555" y2="225" stroke="#334155" stroke-width="1.2"/>
            <line x1="65" y1="185" x2="555" y2="185" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="65" y1="145" x2="555" y2="145" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="65" y1="105" x2="555" y2="105" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="65" y1="65" x2="555" y2="65" stroke="#e2e8f0" stroke-width="1"/>
            <text x="56" y="229" text-anchor="end" font-size="10.5" fill="#475569">0%</text>
            <text x="56" y="189" text-anchor="end" font-size="10.5" fill="#475569">20%</text>
            <text x="56" y="149" text-anchor="end" font-size="10.5" fill="#475569">40%</text>
            <text x="56" y="109" text-anchor="end" font-size="10.5" fill="#475569">60%</text>
            <text x="56" y="69" text-anchor="end" font-size="10.5" fill="#475569">80%</text>
            <text x="85" y="246" text-anchor="middle" font-size="11" font-weight="600" fill="#1e293b">2010</text>
            <text x="235" y="246" text-anchor="middle" font-size="11" font-weight="600" fill="#1e293b">2015</text>
            <text x="385" y="246" text-anchor="middle" font-size="11" font-weight="600" fill="#1e293b">2020</text>
            <text x="535" y="246" text-anchor="middle" font-size="11" font-weight="600" fill="#1e293b">2025</text>
            <polyline points="85,101 235,117 385,137 535,153" fill="none" stroke="#0f172a" stroke-width="2.6"/>
            <circle cx="85" cy="101" r="4" fill="#0f172a"/><text x="85" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">62%</text>
            <circle cx="235" cy="117" r="4" fill="#0f172a"/><text x="235" y="108" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">54%</text>
            <circle cx="385" cy="137" r="4" fill="#0f172a"/><text x="385" y="128" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">44%</text>
            <circle cx="535" cy="153" r="4" fill="#0f172a"/><text x="535" y="169" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">36%</text>
            <polyline points="85,165 235,155 385,145 535,137" fill="none" stroke="#2563eb" stroke-width="2.6"/>
            <circle cx="85" cy="165" r="4" fill="#2563eb"/><text x="85" y="156" text-anchor="middle" font-size="10" font-weight="700" fill="#1d4ed8">30%</text>
            <circle cx="235" cy="155" r="4" fill="#2563eb"/><text x="235" y="170" text-anchor="middle" font-size="10" font-weight="700" fill="#1d4ed8">35%</text>
            <circle cx="385" cy="145" r="4" fill="#2563eb"/><text x="385" y="161" text-anchor="middle" font-size="10" font-weight="700" fill="#1d4ed8">40%</text>
            <circle cx="535" cy="137" r="4" fill="#2563eb"/><text x="535" y="126" text-anchor="middle" font-size="10" font-weight="700" fill="#1d4ed8">44%</text>
            <polyline points="85,209 235,203 385,193 535,185" fill="none" stroke="#059669" stroke-width="2.6"/>
            <circle cx="85" cy="209" r="4" fill="#059669"/><text x="85" y="200" text-anchor="middle" font-size="10" font-weight="700" fill="#047857">8%</text>
            <circle cx="235" cy="203" r="4" fill="#059669"/><text x="235" y="194" text-anchor="middle" font-size="10" font-weight="700" fill="#047857">11%</text>
            <circle cx="385" cy="193" r="4" fill="#059669"/><text x="385" y="184" text-anchor="middle" font-size="10" font-weight="700" fill="#047857">16%</text>
            <circle cx="535" cy="185" r="4" fill="#059669"/><text x="535" y="201" text-anchor="middle" font-size="10" font-weight="700" fill="#047857">20%</text>
          </svg>`,
          checklist: [
            'Identify the line graph, modes, and 2010–2025 timeframe',
            'State the overall reversal between cars and public transit',
            'Report Private Car dropping from 62% to 36%',
            'Report Public Transit overtaking to reach 44%',
            'Mention Cycling climbing steadily from 8% to 20%'
          ],
          model: 'The line graph illustrates changes in daily commuting modes across a metropolitan area between 2010 and 2025. Overall, reliance on private cars declined steeply while public transit and cycling expanded continuously. In 2010, private cars dominated at 62 percent, far ahead of public transit at 30 percent and cycling at just 8 percent. By 2025, however, private cars had dropped to 36 percent and were overtaken by public transit, which climbed steadily to 44 percent. Cycling also more than doubled over the period, reaching 20 percent. In conclusion, commuters shifted substantially toward sustainable public and active transport options.'
        },
        {
          id: 'di-3',
          title: 'Library Spending Breakdown (Pie Chart)',
          difficulty: 'Core',
          topic: 'Pie Chart',
          svg: `<svg viewBox="0 0 600 260" style="width:100%;height:auto;display:block;background:#fff;border:1px solid #e2e8f0;border-radius:10px;font-family:'Plus Jakarta Sans',sans-serif;" role="img" aria-label="Pie chart showing university library spending breakdown in 2025">
            <rect x="0" y="0" width="600" height="260" rx="10" fill="#ffffff"/>
            <text x="300" y="28" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">University Library Budget Allocation (2025)</text>
            <path d="M 190 142 L 190 56 A 86 86 0 0 1 216.6 223.8 Z" fill="#2563eb" stroke="#fff" stroke-width="2"/>
            <text x="242" y="138" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">45%</text>
            <path d="M 190 142 L 216.6 223.8 A 86 86 0 0 1 104 142 Z" fill="#0f172a" stroke="#fff" stroke-width="2"/>
            <text x="159" y="184" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">30%</text>
            <path d="M 190 142 L 104 142 A 86 86 0 0 1 139.4 72.4 Z" fill="#059669" stroke="#fff" stroke-width="2"/>
            <text x="142" y="114" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">15%</text>
            <path d="M 190 142 L 139.4 72.4 A 86 86 0 0 1 190 56 Z" fill="#d97706" stroke="#fff" stroke-width="2"/>
            <text x="169" y="88" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ffffff">10%</text>
            <rect x="335" y="82" width="14" height="14" rx="3" fill="#2563eb"/>
            <text x="358" y="93" font-size="13" font-weight="600" fill="#0f172a">Digital Journals — 45%</text>
            <rect x="335" y="116" width="14" height="14" rx="3" fill="#0f172a"/>
            <text x="358" y="127" font-size="13" font-weight="600" fill="#0f172a">Staff &amp; Services — 30%</text>
            <rect x="335" y="150" width="14" height="14" rx="3" fill="#059669"/>
            <text x="358" y="161" font-size="13" font-weight="600" fill="#0f172a">Print Books — 15%</text>
            <rect x="335" y="184" width="14" height="14" rx="3" fill="#d97706"/>
            <text x="358" y="195" font-size="13" font-weight="600" fill="#0f172a">Equipment &amp; Tech — 10%</text>
          </svg>`,
          checklist: [
            'Introduce the pie chart (2025 university library budget)',
            'State the largest slice: Digital Journals at 45%',
            'Compare with second-largest slice: Staff & Services at 30%',
            'Contrast Print Books (15%) and Equipment (10%)',
            'Conclude on the library’s digital-first priority'
          ],
          model: 'The pie chart breaks down how a university library allocated its budget across four categories in 2025. Overall, three quarters of total spending went to digital journals and staff services combined. Notably, digital journals represented the single largest expenditure at 45 percent, followed by staff and services at 30 percent. In contrast, physical print books accounted for just 15 percent, while equipment and technology formed the smallest share at 10 percent. In conclusion, the chart highlights the institution’s strong shift toward digital research access over traditional print collections.'
        },
        {
          id: 'di-4',
          title: 'Renewable Capacity Growth (Horizontal Bar)',
          difficulty: 'Standard',
          topic: 'Ranked Bar',
          svg: `<svg viewBox="0 0 600 265" style="width:100%;height:auto;display:block;background:#fff;border:1px solid #e2e8f0;border-radius:10px;font-family:'Plus Jakarta Sans',sans-serif;" role="img" aria-label="Horizontal bar chart showing renewable electricity capacity growth by region">
            <rect x="0" y="0" width="600" height="265" rx="10" fill="#ffffff"/>
            <text x="300" y="28" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">Added Renewable Power Capacity by Region (GW, 2025)</text>
            <line x1="150" y1="54" x2="150" y2="224" stroke="#334155" stroke-width="1.2"/>
            <line x1="250" y1="54" x2="250" y2="224" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="350" y1="54" x2="350" y2="224" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="450" y1="54" x2="450" y2="224" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="550" y1="54" x2="550" y2="224" stroke="#e2e8f0" stroke-width="1"/>
            <text x="150" y="242" text-anchor="middle" font-size="10.5" fill="#475569">0</text>
            <text x="250" y="242" text-anchor="middle" font-size="10.5" fill="#475569">50</text>
            <text x="350" y="242" text-anchor="middle" font-size="10.5" fill="#475569">100</text>
            <text x="450" y="242" text-anchor="middle" font-size="10.5" fill="#475569">150</text>
            <text x="550" y="242" text-anchor="middle" font-size="10.5" fill="#475569">200 GW</text>
            <text x="140" y="76" text-anchor="end" font-size="11.5" font-weight="600" fill="#1e293b">East Asia</text>
            <rect x="150" y="61" width="360" height="22" rx="4" fill="#2563eb"/>
            <text x="518" y="76" font-size="11" font-weight="700" fill="#1d4ed8">180 GW</text>
            <text x="140" y="110" text-anchor="end" font-size="11.5" font-weight="600" fill="#1e293b">Europe</text>
            <rect x="150" y="95" width="164" height="22" rx="4" fill="#0f172a"/>
            <text x="322" y="110" font-size="11" font-weight="700" fill="#0f172a">82 GW</text>
            <text x="140" y="144" text-anchor="end" font-size="11.5" font-weight="600" fill="#1e293b">North America</text>
            <rect x="150" y="129" width="128" height="22" rx="4" fill="#059669"/>
            <text x="286" y="144" font-size="11" font-weight="700" fill="#047857">64 GW</text>
            <text x="140" y="178" text-anchor="end" font-size="11.5" font-weight="600" fill="#1e293b">South Asia</text>
            <rect x="150" y="163" width="80" height="22" rx="4" fill="#d97706"/>
            <text x="238" y="178" font-size="11" font-weight="700" fill="#b45309">40 GW</text>
            <text x="140" y="212" text-anchor="end" font-size="11.5" font-weight="600" fill="#1e293b">Latin America</text>
            <rect x="150" y="197" width="44" height="22" rx="4" fill="#64748b"/>
            <text x="202" y="212" font-size="11" font-weight="700" fill="#475569">22 GW</text>
          </svg>`,
          checklist: [
            'Introduce the horizontal bar chart (new renewable capacity in GW in 2025)',
            'State East Asia far outpaced all other regions at 180 GW',
            'Report Europe (82 GW) and North America (64 GW) in 2nd and 3rd',
            'Contrast South Asia (40 GW) and Latin America (22 GW)',
            'Conclude on the sharp regional concentration of clean-energy expansion'
          ],
          model: 'The horizontal bar chart compares newly added renewable electricity capacity across five global regions in 2025, measured in gigawatts. Overall, East Asia dominated clean-energy expansion, contributing more than the next two regions combined. Specifically, East Asia installed 180 gigawatts, ahead of Europe at 82 gigawatts and North America at 64 gigawatts. In contrast, South Asia added 40 gigawatts, while Latin America recorded the lowest expansion at just 22 gigawatts. In conclusion, although renewable power grew worldwide, deployment remained heavily concentrated in East Asia compared with emerging markets.'
        },
        {
          id: 'di-5',
          title: 'Work Arrangement Survey (Data Table)',
          difficulty: 'Challenge',
          topic: 'Table',
          svg: `<svg viewBox="0 0 600 250" style="width:100%;height:auto;display:block;background:#fff;border:1px solid #e2e8f0;border-radius:10px;font-family:'Plus Jakarta Sans',sans-serif;" role="img" aria-label="Comparison table of full-office, hybrid, and remote work survey results">
            <rect x="0" y="0" width="600" height="250" rx="10" fill="#ffffff"/>
            <text x="300" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">Employee Survey by Work Arrangement (2025)</text>
            <rect x="30" y="50" width="540" height="38" rx="6" fill="#0f172a"/>
            <text x="48" y="74" font-size="12" font-weight="700" fill="#ffffff">Work Model</text>
            <text x="230" y="74" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">Satisfaction</text>
            <text x="355" y="74" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">Team Bonding</text>
            <text x="495" y="74" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">Monthly Commute ($)</text>
            <rect x="30" y="92" width="540" height="44" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1"/>
            <text x="48" y="119" font-size="12.5" font-weight="600" fill="#0f172a">Full-Time Office</text>
            <text x="230" y="119" text-anchor="middle" font-size="12.5" font-weight="700" fill="#e11d48">58%</text>
            <text x="355" y="119" text-anchor="middle" font-size="12.5" font-weight="700" fill="#059669">84%</text>
            <text x="495" y="119" text-anchor="middle" font-size="12.5" font-weight="700" fill="#334155">$240</text>
            <rect x="30" y="138" width="540" height="44" fill="#eff6ff" stroke="#bfdbfe" stroke-width="1"/>
            <text x="48" y="165" font-size="12.5" font-weight="700" fill="#1d4ed8">Hybrid (3 days in)</text>
            <text x="230" y="165" text-anchor="middle" font-size="12.5" font-weight="700" fill="#059669">86%</text>
            <text x="355" y="165" text-anchor="middle" font-size="12.5" font-weight="700" fill="#059669">78%</text>
            <text x="495" y="165" text-anchor="middle" font-size="12.5" font-weight="700" fill="#334155">$135</text>
            <rect x="30" y="184" width="540" height="44" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1"/>
            <text x="48" y="211" font-size="12.5" font-weight="600" fill="#0f172a">Fully Remote</text>
            <text x="230" y="211" text-anchor="middle" font-size="12.5" font-weight="700" fill="#2563eb">79%</text>
            <text x="355" y="211" text-anchor="middle" font-size="12.5" font-weight="700" fill="#d97706">52%</text>
            <text x="495" y="211" text-anchor="middle" font-size="12.5" font-weight="700" fill="#059669">$18</text>
          </svg>`,
          checklist: [
            'Introduce the table comparing 3 work arrangements across 3 metrics',
            'Highlight Hybrid achieving the highest satisfaction (86%) with strong bonding (78%)',
            'Contrast Full-Time Office: highest bonding (84%) & cost ($240) but lowest satisfaction (58%)',
            'Note Fully Remote cuts commute cost to $18 but drops team bonding to 52%',
            'Conclude why hybrid emerges as the most balanced compromise'
          ],
          model: 'The table compares employee survey results across three work arrangements—full-time office, hybrid, and fully remote—in 2025. Overall, hybrid work delivered the strongest balance between satisfaction, teamwork, and commuting expense. Specifically, hybrid staff reported the highest satisfaction at 86 percent, solid team bonding at 78 percent, and moderate commute costs of 135 dollars per month. In contrast, full-time office workers had the strongest bonding at 84 percent but lowest satisfaction at 58 percent and highest travel costs at 240 dollars. Fully remote employees saved sharply on commuting at just 18 dollars, yet bonding fell to 52 percent. In conclusion, the data favours hybrid schedules over either extreme.'
        },
        {
          id: 'di-6',
          title: 'Municipal Water Recycling (Process Diagram)',
          difficulty: 'Challenge',
          topic: 'Process',
          svg: `<svg viewBox="0 0 600 220" style="width:100%;height:auto;display:block;background:#fff;border:1px solid #e2e8f0;border-radius:10px;font-family:'Plus Jakarta Sans',sans-serif;" role="img" aria-label="4-stage process diagram of municipal water recycling">
            <rect x="0" y="0" width="600" height="220" rx="10" fill="#ffffff"/>
            <text x="300" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">Four-Stage Municipal Water Recycling Process</text>
            <rect x="24" y="64" width="118" height="106" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
            <text x="83" y="88" text-anchor="middle" font-size="11" font-weight="700" fill="#1d4ed8">STAGE 1</text>
            <text x="83" y="112" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a">Screening</text>
            <text x="83" y="132" text-anchor="middle" font-size="10.5" fill="#475569">Removes debris</text>
            <text x="83" y="148" text-anchor="middle" font-size="10.5" fill="#475569">&amp; coarse solids</text>
            <polygon points="148,117 162,110 162,124" fill="#94a3b8" transform="rotate(180 155 117)"/>
            <rect x="168" y="64" width="118" height="106" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
            <text x="227" y="88" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">STAGE 2</text>
            <text x="227" y="112" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a">Bio-Treatment</text>
            <text x="227" y="132" text-anchor="middle" font-size="10.5" fill="#475569">Microbes break</text>
            <text x="227" y="148" text-anchor="middle" font-size="10.5" fill="#475569">organic waste</text>
            <polygon points="292,117 306,110 306,124" fill="#94a3b8" transform="rotate(180 299 117)"/>
            <rect x="312" y="64" width="118" height="106" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
            <text x="371" y="88" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">STAGE 3</text>
            <text x="371" y="112" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a">UV Disinfection</text>
            <text x="371" y="132" text-anchor="middle" font-size="10.5" fill="#475569">Neutralises</text>
            <text x="371" y="148" text-anchor="middle" font-size="10.5" fill="#475569">pathogens</text>
            <polygon points="436,117 450,110 450,124" fill="#94a3b8" transform="rotate(180 443 117)"/>
            <rect x="456" y="64" width="120" height="106" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="1.5"/>
            <text x="516" y="88" text-anchor="middle" font-size="11" font-weight="700" fill="#047857">STAGE 4</text>
            <text x="516" y="112" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a">Distribution</text>
            <text x="516" y="132" text-anchor="middle" font-size="10.5" fill="#475569">Parks, industry</text>
            <text x="516" y="148" text-anchor="middle" font-size="10.5" fill="#475569">&amp; groundwater</text>
            <text x="300" y="198" text-anchor="middle" font-size="10.5" fill="#64748b">Use present simple passive: “is screened → is treated → is disinfected → is distributed”</text>
          </svg>`,
          checklist: [
            'Introduce the 4-stage municipal water recycling process',
            'Use present simple passive ("is screened", "is treated", "is disinfected")',
            'Link stages sequentially: First → Then → Next → Finally',
            'Mention the final uses (parks, industry, and groundwater recharge)',
            'Close with one summary sentence on safe water reuse'
          ],
          model: 'The diagram outlines a four-stage process used to recycle municipal wastewater safely. Overall, untreated water passes sequentially through physical, biological, and light-based purification before reuse. First, during screening, large debris and coarse solids are filtered out. Next, the water undergoes biological treatment, where beneficial microbes break down dissolved organic waste. In the third stage, ultraviolet disinfection is applied to neutralise any remaining harmful pathogens without heavy chemicals. Finally, the purified water is distributed to irrigate public parks, supply industrial facilities, and recharge groundwater reserves. In conclusion, the process converts waste into a sustainable urban resource.'
        }
      ],
      rl: [
        {
          id: 'rl-1',
          title: 'Biomimicry in Modern Engineering',
          difficulty: 'Core',
          topic: 'Engineering',
          keyNotes: ['Topic: Biomimicry = nature → engineering', 'Bullet train: kingfisher beak → no tunnel boom, −15% electricity', 'Buildings: termite mounds → passive cooling', 'Takeaway: lower waste + lower energy'],
          transcript: 'Today we are examining biomimicry, the practice of borrowing engineering solutions directly from nature. Evolution has tested biological designs for millions of years, producing remarkably efficient structures. A classic example is Japan’s high-speed bullet train, whose nose cone was redesigned after the beak of a kingfisher bird. That change eliminated deafening tunnel booms while cutting electricity consumption by fifteen percent. Similarly, architects now study termite mounds to design naturally ventilated office towers that maintain comfortable temperatures without heavy air conditioning. In short, observing living systems allows engineers to cut waste and energy demand simultaneously.',
          model: 'The lecture discusses biomimicry, which involves applying biological designs to modern engineering problems. The speaker explains that nature has refined efficient solutions over millions of years, citing Japan’s bullet train redesign inspired by a kingfisher’s beak to reduce noise and save energy. Furthermore, architects study termite mounds to create naturally cooled buildings with less air conditioning. In conclusion, learning from living organisms helps engineers build more efficient and sustainable technology.'
        },
        {
          id: 'rl-2',
          title: 'Cognitive Effects of Background Music',
          difficulty: 'Core',
          topic: 'Psychology',
          keyNotes: ['Topic: Music vs study memory', 'Lyrics → hurt reading comprehension (verbal conflict)', 'Soft instrumental → minimal harm, lowers anxiety', 'Advice: lyrics for chores · silence/instrumental for reading'],
          transcript: 'Many students insist they study better while listening to music, so psychologists tested how different tracks affect memory. The findings show a clear split between lyrics and instrumental sound. When participants read dense academic passages while playing vocal songs, comprehension fell noticeably because language lyrics competed with the brain’s verbal processing circuits. By contrast, soft instrumental music had minimal negative impact and helped anxious students feel calmer before tasks. Ultimately, I recommend keeping vocal tracks for routine chores and choosing silence or gentle instrumentals for demanding reading.',
          model: 'The lecture examines how background music influences studying and reading comprehension. Research indicates that songs containing lyrics reduce understanding because spoken words interfere with the brain’s verbal processing. Conversely, calm instrumental music does not impair comprehension much and may help lower anxiety. In conclusion, the speaker advises students to reserve vocal music for simple chores and rely on silence or gentle instrumentals during demanding academic work.'
        },
        {
          id: 'rl-3',
          title: 'Deep-Ocean Hydrothermal Vents',
          difficulty: 'Standard',
          topic: 'Marine Science',
          keyNotes: ['Topic: Hydrothermal vents on dark seafloor', 'Sunlight absent → chemosynthesis replaces photosynthesis', 'Tube worms & crabs thrive on mineral-rich water', 'Significance: expands search for extraterrestrial life'],
          transcript: 'Before the late 1970s, biologists assumed that all complex life ultimately depended on sunlight filtering down to plants. That assumption collapsed when submersibles discovered hydrothermal vents gushing scalding, mineral-rich fluid along deep Pacific ridges. Around these pitch-black chimneys, dense clusters of giant tube worms and pale crabs flourish by relying on bacteria that convert sulphur compounds directly into energy—a process called chemosynthesis. Today, astrobiologists study these ecosystems closely because similar sunless chemistry could potentially support microbial life beneath the icy crusts of distant moons.',
          model: 'The lecture explains how the discovery of deep-ocean hydrothermal vents overturned the belief that complex life requires sunlight. On the dark seafloor, specialised bacteria use chemosynthesis to turn sulphur-rich minerals from scalding vents into energy, sustaining giant tube worms and crabs. As a result, astrobiologists now examine these habitats closely for clues about whether life might survive beneath icy moons in space.'
        },
        {
          id: 'rl-4',
          title: 'Circular Packaging Design',
          difficulty: 'Challenge',
          topic: 'Sustainability',
          keyNotes: ['Topic: Linear vs circular packaging', 'Problem: multi-layer foil pouches cannot be recycled easily', 'Shift: mono-materials + refillable return loops', 'Impact: cuts landfill waste & transport emissions'],
          transcript: 'Supermarket packaging protects food from spoilage, yet conventional multi-layer pouches fuse plastic, foil, and paper so tightly that standard recycling machines reject them entirely. Designers promoting circular packaging tackle this bottleneck in two ways: switching to single-material films that recycle cleanly, and building standardised refillable containers returned by customers for washing and reuse. Although upfront logistics cost slightly more, early pilots show sharp reductions in landfill volume and long-term manufacturing emissions once return loops reach neighbourhood scale.',
          model: 'The lecture contrasts conventional packaging with circular design solutions. The speaker notes that multi-layer pouches cannot be separated by standard recycling plants, prompting designers to adopt single-material films and standardised refillable containers. Despite slightly higher initial logistics costs, early trials demonstrate major reductions in landfill waste and emissions once return systems expand across communities.'
        }
      ],
      asq: [
        { q: 'What do you call a doctor who specialises in treating children?', accepted: ['paediatrician', 'pediatrician'], category: 'Professions' },
        { q: 'How many days are there in a leap year?', accepted: ['366', 'three hundred and sixty-six'], category: 'Calendar' },
        { q: 'What gas do plants absorb from the atmosphere during photosynthesis?', accepted: ['carbon dioxide', 'co2'], category: 'Science' },
        { q: 'What instrument is used to measure atmospheric pressure?', accepted: ['barometer'], category: 'Instruments' },
        { q: 'What is the opposite of artificial?', accepted: ['natural'], category: 'Opposites' },
        { q: 'What do you call a list of books referenced at the end of an academic essay?', accepted: ['bibliography', 'references', 'reference list'], category: 'Academic' },
        { q: 'Which organ in the human body pumps blood?', accepted: ['heart', 'the heart'], category: 'Biology' },
        { q: 'What is the term for animals that eat only plants?', accepted: ['herbivores', 'herbivore'], category: 'Biology' },
        { q: 'What do you call a period of ten years?', accepted: ['decade', 'a decade'], category: 'Time' },
        { q: 'Which hemisphere lies north of the equator?', accepted: ['northern', 'northern hemisphere', 'the northern hemisphere'], category: 'Geography' },
        { q: 'What do you call a person who writes dictionaries?', accepted: ['lexicographer', 'a lexicographer'], category: 'Professions' },
        { q: 'What is the boiling point of water at sea level in degrees Celsius?', accepted: ['100', 'one hundred', '100 degrees'], category: 'Science' },
        { q: 'How many sides does a hexagon have?', accepted: ['six', '6'], category: 'Geometry' },
        { q: 'What do you call a word that has the opposite meaning to another word?', accepted: ['antonym', 'an antonym'], category: 'Language' },
        { q: 'What instrument measures earthquakes?', accepted: ['seismograph', 'seismometer'], category: 'Instruments' },
        { q: 'What is the plural form of phenomenon?', accepted: ['phenomena'], category: 'Language' },
        { q: 'What do you call the scientific study of stars and planets?', accepted: ['astronomy'], category: 'Science' },
        { q: 'What is the term for money borrowed from a bank to buy a house?', accepted: ['mortgage', 'a mortgage'], category: 'Finance' }
      ],
      rts: [
        {
          id: 'rts-1',
          title: 'Returning a Late Library Book',
          difficulty: 'Core',
          register: 'Polite / Formal',
          prompt: 'You borrowed a textbook from the university library for a research assignment, but you accidentally left it at your parents’ house over the weekend and it is due tomorrow morning. Call the librarian to explain the situation, apologise for the delay, and ask if you can extend the return date by two days.',
          checklist: [
            'Greet the librarian politely and state the book/due date',
            'Explain briefly why you cannot return it tomorrow',
            'Ask clearly for a two-day extension and thank them'
          ],
          model: 'Hello, I’m calling about a textbook I borrowed that is due back tomorrow morning. I’m really sorry, but I accidentally left it at my parents’ house over the weekend and I won’t be able to collect it until Tuesday evening. Would it be possible to extend the loan by two days so I don’t incur a late fee? I’ll make sure to bring it straight back on Wednesday morning. Thank you very much for your help, and please let me know if I should email my student ID to confirm.'
        },
        {
          id: 'rts-2',
          title: 'Noisy Late-Night Neighbour',
          difficulty: 'Core',
          register: 'Polite / Casual',
          prompt: 'Your neighbour has been playing loud music past midnight for the past three nights, and you have an important morning exam this week. Speak politely to your neighbour to mention the noise, explain how it affects your sleep and exam prep, and suggest a reasonable quiet time.',
          checklist: [
            'Open calmly and friendly without accusing aggressively',
            'Mention the late-night music and your upcoming exam',
            'Suggest a fair quiet hour (e.g., 10:30 or 11 p.m.)'
          ],
          model: 'Hi there, sorry to bother you, I just wanted to have a quick word about the music over the last few nights. I know it’s easy to lose track of time, but it’s been going past midnight and I’ve got an early morning exam this week, so it’s been really hard to get enough sleep. Would you mind keeping the volume down after around ten-thirty on weeknights? I’d really appreciate it, and good luck with your week too.'
        },
        {
          id: 'rts-3',
          title: 'Missing Item in a Delivery Order',
          difficulty: 'Standard',
          register: 'Polite / Formal',
          prompt: 'You ordered three items online for a college presentation tomorrow, including a wireless presenter remote, but the box arrived with only two items. Call customer service to report the missing remote, mention why it is urgent, and request an express replacement or refund.',
          checklist: [
            'State your order issue clearly right at the start',
            'Explain that the presenter remote is missing and needed tomorrow',
            'Ask for an express replacement or prompt refund'
          ],
          model: 'Good afternoon, I’m calling regarding an online order that arrived this morning. I ordered three items for a college presentation tomorrow, but the wireless presenter remote was missing from the box. Because I need it first thing tomorrow, could you please check whether an express replacement can be sent out today? If same-day dispatch isn’t possible, I’d like to request a quick refund so I can pick one up locally. Please let me know what you need from me to sort this out.'
        },
        {
          id: 'rts-4',
          title: 'Explaining a Mistake to a Project Partner',
          difficulty: 'Standard',
          register: 'Semi-formal',
          prompt: 'While formatting your shared group slide deck late last night, you accidentally deleted one chart slide created by your classmate Sara. Call Sara immediately to own up to the mistake, reassure her that you still have the raw data, and offer to rebuild the chart before today’s class.',
          checklist: [
            'Own the mistake honestly right away without blaming tools',
            'Reassure her the raw data is safe',
            'Offer to rebuild and ask her to review the final version'
          ],
          model: 'Hi Sara, I’m calling right away because I noticed a mistake I made while formatting our slides last night. I accidentally deleted your chart slide when rearranging the deck, and I’m really sorry about that. The good news is we still have the exact raw numbers in our shared spreadsheet. I’m rebuilding the chart right now and will send it over within twenty minutes so you can double-check everything before class. Thanks for understanding!'
        },
        {
          id: 'rts-5',
          title: 'Requesting a Shift Swap at Work',
          difficulty: 'Challenge',
          register: 'Polite / Formal',
          prompt: 'You are scheduled to work a Saturday morning shift at a café, but your sister’s graduation ceremony was moved to that exact morning. Speak with your store manager to explain the sudden change, mention that a colleague named Leo agreed to cover your hours, and ask for official approval.',
          checklist: [
            'Give clear reason for the request (graduation rescheduled)',
            'Show proactive solution (Leo offered to swap)',
            'Ask politely for approval and confirm follow-up'
          ],
          model: 'Good morning, do you have a minute to talk about Saturday’s morning shift? My sister’s graduation ceremony was just moved to Saturday at ten, so I’d really love to be there if possible. Before coming to you, I checked with Leo and he’s completely happy to swap his Sunday afternoon shift for my Saturday morning one. Would you be okay approving that swap on the roster? I’d be very grateful, and I’ll double-check everything with Leo right away.'
        }
      ],
      sgd: [
        {
          id: 'sgd-1',
          title: 'Should Lecture Attendance Be Mandatory?',
          difficulty: 'Core',
          topic: 'Education',
          keyNotes: ['Maya: Compulsory helps first-years avoid falling behind/cramming', 'Liam: Penalises working adults who learn better via recordings', 'Nadia: Compromise — big lectures optional, seminars/labs mandatory'],
          speakers: [
            { name: 'Speaker 1 (Maya)', pitch: 1.12, rate: 0.94, line: 'I actually think making lectures compulsory helps first-year students stay disciplined. When everything is recorded online, it is far too easy to fall behind and cram the entire semester into one stressful week before finals.' },
            { name: 'Speaker 2 (Liam)', pitch: 0.86, rate: 0.94, line: 'I see your point, Maya, but university students are adults with jobs and family duties. Requiring physical attendance penalises people who genuinely learn better by reviewing recorded lectures at their own pace and pausing to take clear notes.' },
            { name: 'Speaker 3 (Nadia)', pitch: 1.0, rate: 0.92, line: 'Maybe the middle ground is best: keep standard lectures optional with good recordings, while making small interactive seminars and lab sessions mandatory. That way students keep flexibility without losing face-to-face discussion.' }
          ],
          model: 'The group discussed whether university lecture attendance should be mandatory. The first speaker argued that compulsory attendance keeps first-year students disciplined and prevents them from falling behind with recorded content. The second participant disagreed, noting that adult learners often balance work or family duties and may study more effectively using recordings at their own pace. A third speaker proposed a compromise in which large lectures remain optional while interactive seminars and labs stay mandatory. Overall, the discussion highlighted the need to balance academic accountability with student flexibility.'
        },
        {
          id: 'sgd-2',
          title: 'Paper Menus vs QR Code Menus in Cafés',
          difficulty: 'Core',
          topic: 'Hospitality',
          keyNotes: ['Arjun: Fast price/stock updates + less reprinting waste', 'Claire: Less welcoming; excludes older diners or low batteries', 'Tom: Offer both — QR on table + reusable paper menus at counter'],
          speakers: [
            { name: 'Speaker 1 (Arjun)', pitch: 0.88, rate: 0.94, line: 'From a café owner’s perspective, QR code menus make total sense. Updating prices or hiding sold-out dishes takes seconds online, and it saves reprinting hundreds of laminated sheets every season.' },
            { name: 'Speaker 2 (Claire)', pitch: 1.14, rate: 0.94, line: 'Sure, but as a customer I find them frustrating. Not everyone wants to stare at a phone screen during dinner, especially older guests or people whose battery is almost dead. A simple printed menu feels much more welcoming.' },
            { name: 'Speaker 3 (Tom)', pitch: 0.96, rate: 0.92, line: 'Why not keep both? Put a small QR card on the table for quick updates and allergen filters, while keeping a few reusable paper menus ready at the counter for anyone who prefers reading on paper.' }
          ],
          model: 'The speakers debated the use of QR code menus versus traditional paper menus in cafés. One participant emphasised the operational advantages for businesses, such as updating prices instantly and cutting printing waste. Another disagreed from a customer standpoint, arguing that phone menus feel less welcoming and exclude older diners or guests without charged phones. The third speaker recommended offering both options together—digital QR codes for quick updates alongside printed menus on request. Overall, the group suggested that convenience should not come at the expense of hospitality.'
        },
        {
          id: 'sgd-3',
          title: 'City Bike-Sharing Funding',
          difficulty: 'Standard',
          topic: 'Transport',
          keyNotes: ['Ben: Should be tax-funded like buses to cut emissions', 'Sofia: Better run by private sponsors with low user fees', 'Daniel: Hybrid — city owns docks & sets caps; sponsors fund upkeep'],
          speakers: [
            { name: 'Speaker 1 (Ben)', pitch: 0.87, rate: 0.94, line: 'If cities subsidise roads and buses, they should also fund public bike-sharing out of transport budgets. Cheap rides lower traffic emissions and solve the gap between train stations and residential streets.' },
            { name: 'Speaker 2 (Sofia)', pitch: 1.13, rate: 0.94, line: 'Full public funding can strain tight city budgets, though. Private operators supported by modest ride fees and corporate sponsorships maintain bicycles faster and expand coverage without raising local taxes.' },
            { name: 'Speaker 3 (Daniel)', pitch: 0.98, rate: 0.92, line: 'A public-private partnership might solve both worries: the council owns the docking network and caps rider fares, while private sponsors cover routine repairs and app upgrades.' }
          ],
          model: 'The group discussed how municipal bike-sharing schemes should be financed. One speaker argued that local governments should fund them like public buses because they cut emissions and connect neighbourhoods to rail hubs. Another participant raised budget concerns, advocating private operators backed by rider fees and sponsorships to maintain service quality without higher taxes. A third speaker suggested a public-private compromise where the city controls fares and infrastructure while sponsors pay for repairs. Overall, the panel favoured reliable, affordable access over purely public or private funding.'
        },
        {
          id: 'sgd-4',
          title: 'AI Tools in Undergraduate Assessment',
          difficulty: 'Challenge',
          topic: 'Education',
          keyNotes: ['Priya: Ban unsupervised use on take-home essays to keep grading fair', 'Owen: Teaching ethical AI editing prepares students for modern jobs', 'Hana: Mix formats — live oral/in-class tasks + transparent AI-assisted drafts'],
          speakers: [
            { name: 'Speaker 1 (Priya)', pitch: 1.15, rate: 0.93, line: 'My concern is fairness. When take-home essays can be drafted effortlessly by automated tools, degrees lose credibility because graders can no longer tell who actually mastered the material.' },
            { name: 'Speaker 2 (Owen)', pitch: 0.85, rate: 0.93, line: 'I understand that, yet banning technology outright ignores reality. Every graduate will encounter AI software at work, so universities should teach students how to verify facts and critique drafts responsibly.' },
            { name: 'Speaker 3 (Hana)', pitch: 1.0, rate: 0.91, line: 'Perhaps we should redesign assessments instead: use supervised in-class writing or short oral defences to verify core mastery, while allowing transparent, documented AI use on longer research projects.' }
          ],
          model: 'The panel debated how universities should handle artificial intelligence in student assessment. One participant worried that unmonitored take-home essays undermine academic fairness and degree credibility. Another argued that outright bans are unrealistic, urging colleges to train graduates to verify and critique AI output ethically for future careers. A third speaker proposed combining supervised oral or in-class exams to test mastery with transparent, documented AI use on research assignments. Overall, the group concluded that assessment design must evolve alongside technology.'
        }
      ]
    }
  };
})();
