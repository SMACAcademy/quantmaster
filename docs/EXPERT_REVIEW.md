# Expert panel review (December 2026)

A review of QuantMaster's content and product by four independent reviewers, each looking from one angle, followed by a debate on what to do first. It is the plan for the next stretch of work; contributions towards any item are welcome (see [CONTRIBUTING.md](../CONTRIBUTING.md)).

| Reviewer | Looked at |
| --- | --- |
| **Question-paper setter** (CAT, XAT, IPMAT, IBPS/SBI, SSC, RRB, placement tests) | Question quality, difficulty, wrong options, question types, mock papers, errors |
| **Coaching faculty and teacher** | Lessons, explanations, shortcuts, sequencing, revision material and printables |
| **Syllabus expert** | Every quant and reasoning topic asked across Indian and international exams, compared with what the app has |
| **Industry and ed-tech expert** | Learner journeys (bank PO in 60 days, CAT from 70th to 95th percentile, TCS NQT in 2 weeks, the night before an exam) and exam readiness |

The reviewers read the content files and code; they changed nothing. The most serious findings were then checked again by hand before ranking.

## What works

- **Answers are accurate.** About 75 questions were worked by hand (hand-written ones re-solved, generated ones checked) and no wrong answer was found. Wrong options are usually built from real mistakes, and syllogism and quadratic-comparison wording matches IBPS papers.
- The simulations, the 3D tour and the offline, account-free design go well beyond free alternatives.
- Where a lesson exists it teaches from first principles ("percent of what?", the parts model for ratios, "try to break the conclusion" in syllogisms), and the `commonMistakes` entries name the exact wrong answer a student gives.

## What the panel found

1. **Answer positions could be gamed.** In hand-written single-answer questions the keyed answer was option (a) 342 times out of 763 (45%), and (d) only 30 times, and options were shown in stored order. Some topics were 100% (a). *Fixed in Wave 0.*
2. **Mock papers did not match the real exam.**
   - CAT sections drew easy generated questions, leaving about 14 spare minutes where real CAT is a race. *Fixed in Wave 0.*
   - SSC and bank papers asked for typed answers, which those exams never do, so option elimination could not be practised. *Fixed in Wave 0.*
   - Bank papers break 5-question puzzle and DI sets into separate puzzles. *Fixed in Wave 2.*
3. **"Complex" mostly means clerk or SSC level.** 420 of 532 complex questions take 2 to 3 steps; the median complex time is 85 s against CAT's 109 s.
4. **Teaching is thin in places.** 216 of 521 concepts have no lesson, only formula cards; 59 of 94 topics have no worked-example block; shortcuts never say when *not* to use them; only 13 of 1,601 explanations show the faster exam method.
5. **Printouts carry no source.** Printed sheets have no link, licence, date or page number, and there is no one-page summary per topic or night-before master sheet.
6. **Learners lost work and had no plan.** A mock in progress was lost on reload and a finished analysis could not be reopened (*both fixed in Wave 0*). Nothing asks which exam the learner is preparing for, or when (*fixed in Wave 3*).

## The debate

| Question | Views | Decision |
| --- | --- | --- |
| More content first, or trust first? | The teacher wanted lessons for the 216 concepts; the setter wanted the option and mock fixes. | **Trust first.** The fixes are small, and nothing else counts while scores can be gamed. |
| Include verbal and critical reasoning? | Keys can be disputed; but bank mains, CLAT, GMAT and XAT need it. | Rule-based types (if-then logic, class Venn diagrams, selections, truth-tellers) get generators that check their own answers. Statement-based and critical reasoning are **hand-written, reviewed by a person and marked "not machine-verified"**, and kept out of the daily challenge. XAT ethical dilemmas are skipped: they have no provable key. |
| Non-verbal (figure) reasoning? | Every reviewer called it a large gap for SSC, railway and placement tests. | **Include it**, on a new figure engine that proves each item has exactly one right answer. Mark these items as visual-only for screen readers. |
| Medical exams? | | NEET has no quant or reasoning. The one real case found is the **Army MNS B.Sc Nursing** General Intelligence test (reasoning, no quant). Don't market to medical aspirants beyond that. |
| Typed answers? | | Keep them for CAT and IPMAT. Use **multiple choice only** for SSC and bank, with 5 options for IBPS and SBI. |

## Action plan, highest value first

Effort: S = days, M = a week or two, L = several weeks.

### Wave 0: make scores trustworthy (done)

1. Options are shown in a shuffled order that is fixed per question, with "None of these" style options kept last. Standard formats (data sufficiency, "Only conclusion I follows", x-y comparison, Quantity A/B) and questions whose solutions name a letter keep their order. A test checks the right answer is spread evenly across positions.
2. Mock sections use only the difficulties they ask for, so CAT papers no longer contain easy questions.
3. Each exam pattern lists the question types its paper uses. SSC and bank papers are multiple choice only; typed-answer generators appear there with close options (about 5% apart, the answer at any rank), five options for IBPS and SBI. The converted question rebuilds exactly from its id.
4. A mock in progress is saved after every change and can be resumed after a reload or a closed tab (the exam clock keeps running). The newest five analyses are kept whole and can be reopened from the mock page.
5. Smaller fixes: 35 puzzle, seating and blood-relations solutions now end with the answer; six one-step questions are no longer labelled complex; warning boxes in lessons look different from tips; "Today's challenge" waits for every topic pack so it is the same set for everyone; three generators lost their implausible wrong options.

### Wave 1: printables hub (`#/print`) (done)

6. A footer on every printed page: site and GitHub link, a QR code drawn in the app (no network needed), "Free and open: content CC BY-SA 4.0, code MIT, © SMACAcademy and contributors", edition (build date and commit) and print date, page x of y, and a one-line "How to use". App-only controls are hidden when printing. The existing formula, shortcut, trap and strategy sheets and the tables print with the same footer.
7. A one-page summary for each topic: the big idea, up to 8 formulas, up to 5 shortcuts with a worked example each, the top 3 traps (wrong → right), 2 solved examples (the steps and the quick method), 3 self-test questions with the answers printed upside down. Topics whose questions need a chart, figure or puzzle setup draw it once and the self-test points back to it. The sheet trims itself one step at a time until it fits; tests check every topic fits one A4 side, on screen and in a printed PDF. ("When not to use" each shortcut waits for Wave 5, item 18.)
8. A night-before master sheet (4 sides: the two key formulas and the commonest trap in every topic), a formula index (every card, A to Z), and a one-side exam-day kit for each mock pattern: a time plan per section with time kept for a second pass, when a guess pays (worked out from the marking), the attempts needed for 40–60% at 70–90% accuracy, and what to leave for later.
9. Topic notes (the lessons printed, with "Try it" answers at the end), worksheets of 12 questions easy to hard with the answer key on its own page, and personal sheets ("my mistakes", "cards I keep forgetting"). Each worksheet has a code (like K7Q-4821-3F) and a QR code that open the same questions in the app, in the same option order; a sheet printed from older content is flagged when reopened.

### Wave 2: exam realism

10. **Question sets** *(done)*: one chart, puzzle or caselet feeding 4 to 5 questions, in the data, in mock papers and in new generators. Authored questions that repeat one chart, table or caselet are linked into sets (42 of them); four set generators (a two-store bar graph, an office caselet, eight around a table, a five-floor colour puzzle) each ask five questions on one stimulus; bank DI and puzzle sections take whole sets of five; sets stay together in practice, carry a "Questions 6–10 are based on this graph" label, print their data once on worksheets, and can be practised on their own from the topic page.
11. **Bank question types** *(done)*: Quantity I vs II, "? ≈" approximation with close options, the usual bank number-series patterns, bigger DI tables with missing values, puzzles with 8 to 10 people and 2 to 3 attributes. New generators (`src/generators/templates/bankTypes.js`): Quantity I vs II word problems (interest, train speed, roots against a number) with the five bank choices in their printed order; two "? ≈" forms with five options about 8% apart, listed in ascending order; missing-term and wrong-term series on eight bank patterns (×1 + 1, ×2 + 2…; + squares, + cubes, ×0.5, ×1, ×1.5…, + primes, doubling differences, ×k ± 1); a six-shop DI table with one figure missing in every row; and an eight-person, eight-floor puzzle with a colour and a city each (16 to 18 clues, built so that exactly one arrangement fits and every clue is needed, checked by a second solver). Both new sets feed the bank mock sections.
12. **Recalibrate difficulty and add a true hard tier for CAT** *(done)*: 2 or more concepts, 2 to 3 minutes each. A fourth difficulty, "Hard (CAT)", is checked by the validator (two or more formulas, 100 to 200 seconds, four or more solution steps). 57 written questions were relabelled by rule: 23 long multi-concept "complex" ones became hard; 21 quick two-step "complex" ones and 8 four-step "easy" ones became medium; 4 one-step "medium" ones became easy. 13 new hard generators join two ideas each, from meeting trains and leaving workers to Fermat with the Chinese remainder theorem, Bayes with two bags, and a cylinder with cones hollowed out (`src/generators/templates/catHard.js`). Each CAT quantitative section now reserves places for hard questions (8 of 22), so the paper fills the 40 minutes. Hard questions stay out of everyday practice and have their own "Hard (CAT)" button on the topic page.
13. **Make speed count** *(done)*: use each question's target time, make mastery need speed as well as accuracy, add 30 and 36-second timers, and daily goals of 60 to 150 questions. The exam timer now defaults to each question's own target time (its `estimatedSeconds`), with 30 s (bank prelims) and 36 s (SSC) as fixed choices beside 45, 60 and 90 s. After each answer the feedback shows "Answered in 32 s · target 45 s", and results count the correct answers given within target. A correct answer within target earns full mastery plus a small bonus; up to twice the target earns three quarters, slower half; and "Strong" needs at least three answers within target (scores already earned are never lowered). Daily goals go up to 60, 100 and 150 questions.

### Wave 3: personal plan and more exams

14. Ask for the exam and its date, then build a phased plan (learn → sectional tests → mocks → revise), with exam tags on topics. *(done)* A Plan page (`#/plan`) asks for the exam (Bank PO and clerk, SSC CGL, CAT, campus placements) and its date. The days from that day to the exam are shared out: about half to learning, a fifth each to sectional tests and full mocks, and the last tenth (2 to 14 days) to revision; under a week skips straight to mocks. The phases are fixed from the day the plan is made, so they move on as the days pass. Each day the plan gives tasks for its phase: the next exam topics to learn (foundations first, started ones first) with the pace needed, a timed sectional test on the weakest section at the paper's own pace, a full mock, or formulas and mistakes. The dashboard shows the plan and today's tasks. An exam's topics, and how much each counts, come from its mock patterns, so topic pages say which exams ask them ("Asked in Bank · SSC"), and Topics can be filtered by exam (`src/plan/`).
15. A 20-minute diagnostic test, sectional tests, and buttons on the mock result to practise weak topics or retry the questions got wrong. *(done)* Each exam has a diagnostic: 20 easy and medium questions in 20 minutes across every section of its papers (at least one a section, the rest by size), with no negative marking. Its answers feed mastery, and the plan asks for it first. Every section of every paper can be taken on its own as a sectional test, with the paper's marking and its share of the time; the plan's sectional phase starts the weakest one. Both are found again by id (`bank-prelims~s3`, `diagnostic-bank`), so history and saved analyses work as for full papers. After any mock, "Next steps" retries every question not answered right (untimed, with hints and solutions), practises the three weakest topics, or starts the same test again.
16. New mock patterns: TCS NQT (sections locked), AMCAT, eLitmus, RRB NTPC, SSC CHSL, bank mains, CSAT Paper II, CDS, AFCAT, GATE General Aptitude, CUET General Test, IPMAT, CAT DILR, GRE, and GMAT Data Insights (needs its own question formats). *(done)* 16 new papers, from published patterns checked in December 2026 (official notices where they could be reached; otherwise coaching sites, and the paper's description says where a figure is uncertain). Only the aptitude and reasoning parts are set; verbal, general-awareness and computer sections are named as left out. New in the engine: sections that each run on their own clock and close for good (TCS NQT, AMCAT, IPMAT Indore, GRE), surviving a reload; marks per section (GATE's one- and two-mark questions); question types per section (IPMAT's multiple-choice and short-answer sections); and eLitmus marking, where wrong answers up to a quarter of those attempted in a section cost nothing. Every exam can be chosen for the study plan and has its own diagnostic, and the Mock tests page filters by exam. **GMAT Data Insights** came later, in Wave 6, with its own formats: two-part analysis, a table to sort, several sources on tabs, and sentences to complete from a graph (20 questions in 45 minutes, a figure taken from coaching guides because the official site could not be read). Adaptive testing (AMCAT, GRE, GMAT) is not simulated.

### Wave 4: missing topics

| Priority | Reasoning | Quant and DI |
| --- | --- | --- |
| **P1** | Figure series, analogy, classification, matrix and pattern completion; class Venn diagrams ("doctors, women, mothers"); selections and groupings; statement and assumption, conclusion, course of action, cause and effect, argument strength; critical reasoning (strengthen, weaken, paradox) | Bank Quantity I vs II |
| **P2** *(done)* | Counting figures; embedded figures; mirror and water images of figures; paper cutting; number matrix and missing number in a figure; truth-tellers and liars; logical connectives (if-then, unless); 3-statement data sufficiency; word formation and alphabet test; digit arrangement; new-pattern coding | Quartiles, percentiles, box plots, normal distribution, scatter plots (GRE, GMAT, CLAT) |
| **P3** *(done)* | Network and flow puzzles, eligibility tests, time sequence | Expected value and Bayes; derangements; identical objects into identical boxes; rectangles on grids; maxima, minima and linear programming; matrices, determinants and binomial theorem (IPMAT); sine and cosine rules, locus, triangle area from coordinates |

*Wave 4a (done):* five P1 topics, each with a lesson, rule cards, the six-level ladder, at least 21 hand-written questions, a simulation and generators: **statement reasoning** (assumption, conclusion, course of action, cause and effect, argument strength), **critical reasoning** (assumption, strengthen, weaken, paradox, inference, flaw), **Venn diagrams of classes** (with a new `classes` figure), **selections and groupings** (every answer re-solved by enumeration) and **Quantity I vs Quantity II** (every relation recomputed exactly). Each joins the mock sections where its exam sets it. The verbal topics' generators draw on a fixed bank of original statements whose roles are set by construction, so they are only as good as that bank. Still to do in Wave 4: the figure-based P1 topics (figure series, analogy, classification, matrix and pattern completion), then P2 and P3.

*Wave 4b (done):* the two figure-based P1 topics, each with a lesson, rule cards, the six-level ladder, 21 hand-written questions, a simulation and generators: **figure series, analogy and odd one out** and **figure matrices and pattern completion** (3 × 3 and 2 × 2 matrices by row and column changes, distribution of three and superimposition, and mirrored or turned patterns with a quarter missing). Both rest on a new rule-driven figure model with a `figures` figure: figures are compared by what is drawn, so a turn that cannot be seen is no change, and every question, hand-written or generated, is solved again from its pictures alone and must have exactly one answer, with each wrong option the answer with one named mistake. Where a figure fits more than one rule the solver takes the simplest, as a setter intends. Both join the SSC, RRB, AFCAT and CUET reasoning sections. Still to do in Wave 4: P2 and P3.

*Wave 4c (done):* all of P2. Six new topics, each with a lesson, rule cards, the six-level ladder, 21 hand-written questions, a simulation and generators:
- **counting figures and embedded figures**: a line-figure engine counts every triangle, square and rectangle by enumeration, and a hidden figure must fit, unturned and unscaled, in exactly one candidate;
- **mirror and water images and paper cutting of figures**: unfolding is checked against folding every point of the sheet forward;
- **number matrices and missing numbers in figures**: a question stands only if exactly one rule from a catalogue of about 120 exam rules fits;
- **truth-tellers, liars and logical connectives**: worlds are enumerated and statements checked by truth tables, with "unless" read as "if not" and "either–or" answers right under both readings;
- **word formation, alphabet test and digit arrangement**: letter pairs counted in both directions, and "meaningful words" asked only with the words given as options;
- **quartiles, percentiles, box plots, the normal curve and scatter plots**: every quartile asked uses data on which the common methods agree.

The bank **three-statement data sufficiency** form joins both data sufficiency topics, and **new-pattern coding** (sentence codes, conditional symbol codes, word rules) joins coding-decoding, as new questions, cards and generators. Learners' saved progress is untouched: no level or question ids changed.

There was no GMAT, CLAT or bank mains reasoning paper at the time, so those topics join the GRE, CAT, IPMAT, SSC, RRB, AFCAT, CSAT, campus and bank prelims sections instead. Still to do in Wave 4: P3.

*Wave 4d (done):* all of P3. Nine new topics, each with a lesson, rule cards, the six-level ladder, 21 hand-written questions, a simulation and generators:
- **networks and flow puzzles**: junction balances, maximum flow and its bottleneck cut, quickest and cheapest routes and route counts, in CAT-style sets of four; every answer is found one way (Edmonds–Karp, Dijkstra) and checked another (every cut, every route);
- **eligibility tests**: the bank decision-making format with its five printed outcomes, decided by a rule engine and checked again by filling every missing fact both ways;
- **time sequence and scheduling**: late arrivals, buses every k minutes, day offsets, overlapping memories and fast or slow watches, each checked minute by minute or date by date;
- **conditional probability, Bayes and expected value**, with a probability-tree figure, every answer an exact fraction checked by listing the sample space;
- **distributions, derangements and grid counting**: objects into boxes in all four cases, Stirling numbers and partitions, derangements, rectangles on a grid and routes past a closed or required crossing, all checked by brute force;
- **maxima, minima and linear programming**: quadratics on a range, fixed sums and products, profit with price, and feasible regions solved by their corners and checked on a grid, including plans where rounding the corner down is wrong;
- **matrices and determinants** and **the binomial theorem**, at IPMAT level;
- **sine and cosine rules**, including the ambiguous case, every triangle checked by placing it in coordinates.

**Locus** (perpendicular bisector, circle of a fixed distance ratio, parabola, fixed-area lines) and more **triangle area from coordinates** join coordinate geometry as 11 new questions, without changing any existing ids.

The topics join the mock sections that set them: CAT QA and DILR, IPMAT, GRE, CDS, GATE, eLitmus, campus, SSC, RRB, AFCAT, CSAT and bank prelims. Wave 4 is complete.

Already covered, so not gaps: typed answers (TITA), Quantity A/B, quadratic comparison, wrong and missing-term series, DI with missing values, caselets, tournaments, routes and schedules, dictionary order, letter and alphanumeric series, mirror images of letters and clocks, paper folding and punching, cubes and dice, SSC-style geometry figures.

### Wave 5: teaching depth

17. Lessons for the 216 untaught concepts, most-asked first: successive and reverse percentages, man-days and efficiency, cyclicity and remainders, Pythagoras and similarity, log laws, GP sums.
18. "Use when" and "Don't use when" on all shortcut cards, and a "long way and exam way" solution on questions.
19. Fix topic prerequisites (percentages after fractions and decimals; time and work after HCF and LCM; caselets after percentages, averages and ratio), complete the fraction-to-percentage card (1/7, 1/9, 1/11, 1/12), and add a glossary for learners who studied in an Indian language.

*Wave 5a (done):* the groundwork, with **Percentages** as the finished model. Its 11 untaught concepts now have lessons (parts, wholes and changes; successive and reverse changes; comparisons, marks, votes and growth), placed just before the levels that practise them, so no level a learner has opened is locked again. All 11 of its shortcuts say when to use them and when not to, and 48 questions show an **exam way** beside the long way; the validator refuses an exam way that does not reach the keyed answer. Item 19 is done: prerequisites are corrected and, for the first time, shown on topic pages ("Builds on"); the fraction card has 1/7, 1/9, 1/11 and 1/12; and a searchable, printable **glossary** (`#/glossary`) gives 110 exam words in plain English, Hindi and Tamil. The Hindi and Tamil words have not yet been checked by a native-speaking teacher. Still to do in Wave 5: lessons for 217 concepts, 307 shortcuts and exam ways in the other topics.

*Wave 5b (done):* the rest of **arithmetic and algebra**, 54 topics. Their 127 untaught concepts now have 96 new lessons with 145 check questions, all 159 of their shortcuts say when to use them and when not to, and 485 more questions show an exam way. Along the way some older content was corrected: cards for a missing digit (0 and 9 can both work), the time for a given clock angle, skipped zero counts and the cube of a two-digit number; a question with two equal options (1/10 and 10%); and 17 reasoning explanations that spoke of "the first option" or "the last option" while the app showed the options in another order (such questions now keep their written order). Still to do in Wave 5 (5c): lessons for 90 concepts, 148 shortcuts and exam ways in geometry, counting, data and reasoning.

*Wave 5c (done):* the last 62 topics: **geometry, counting, data and reasoning**. Their 90 untaught concepts now have 68 new lessons with 102 check questions, all 148 of their shortcuts say when to use them and when not to, and 581 more questions show an exam way. Lessons can now hold tables and charts as well as figures. That completes Wave 5: all 651 concepts have a lesson, all 318 shortcuts have their guidance, and 1,114 questions show an exam way. Along the way nine older geometry figures were redrawn to match their marked angles, three data questions were filed under the right concept, and more explanations that named options by their place now quote them. Still open from 5a: a native-speaking teacher's check of the Hindi and Tamil glossary.

### Wave 6: reach

20. Teacher mode: one shared paper for a whole batch through a link; students send back a short score code and the teacher gets a batch rank, all computed on the device; a printable test with an answer key.

*Wave 6a (done):* teacher mode, at `#/teach`. A teacher makes a paper (any exam paper, one of its sections, or a test on chosen topics, with its own size, clock and marking) and shares one link. The link carries the whole paper, so every student gets the same questions even if the site is updated meanwhile. Each phone gives a score code on its first attempt only; the teacher pastes the codes in (a whole chat at a time), and the app ranks the batch, marks it exactly as each student's own result page did, lists the questions that went worst and downloads a CSV. The paper prints with an answer key. The codes are not signed, so the page says plainly that they are not proof against cheating.

21. Skip the 3D tour on low-end phones (Save-Data or low device memory), translate the interface into Hindi and Tamil, and add text descriptions of figures for screen readers.

*Wave 6b (done):* a phone with Data Saver on, asking for reduced data, or reporting 2 GB of memory or less (`src/app/device.js`) gets the still home page and never downloads the 3D tour (587 kB) unless asked; the choice is remembered. Screen readers: an audit of every rendered page found that every figure and chart in the questions, all 293 lesson pictures and all 118 simulations already carry text descriptions (the data validator requires them for content). The one gap, the weekly practice chart on the progress page, now reads one sentence a day. A browser test now checks every simulation and every lesson picture for words, so a new picture without them fails the build.

*Wave 6c (done, needs a native speaker's check):* the interface in Hindi and Tamil, chosen in the footer or in Settings and remembered. About 580 wordings (navigation, buttons, headings, messages, results, the mock-test screens, counts with numbers in them) are translated in `src/i18n/words.js`, one row per wording, with `npm run words:export` and `words:import` so a teacher can correct them in a spreadsheet. Questions, lessons, exam names and the legal pages stay in English, as most exam papers print them; the printables and the teacher page came with 6d. Tests check that every `{placeholder}` survives translation, that no translated wording is also question or lesson text (so content can never change language by accident), and that no row is left unused. Every main screen was checked at phone width in both languages; longer Tamil words wrap rather than push the page sideways. The translations are a careful first version, not yet reviewed by a native-speaking teacher.

*Wave 6d (done, needs a native speaker's check):* the rest of the interface. Reading the source for wording with no translation showed that 6c had left several hundred in English: most of the results page and the mock analysis, dashboard suggestions, empty pages, dialogs, achievements and streak messages. Those are now translated, and so are the printables (headings, footers, instructions, answer keys, the exam-day kit) and the whole teacher page, on both the teacher's and the student's side: about 1,400 wordings in all. A test (`tests/helpers/uiWords.js`) now reads the source of every screen and fails if any wording on it has no Hindi or Tamil, so new screens cannot be left half translated. A real level, a mock and a batch paper were played through in both languages at phone width, and every one-page summary and exam-day kit still fits one A4 side. The review page, which was wider than a phone screen in every language, is fixed. Still in English on purpose: questions, lessons, formula cards, simulations, the tables, exam names and exam advice, the 3D tour and the legal pages.

## Sources for exam syllabi

Many exams (CAT, IPMAT, eLitmus) publish no official syllabus, so several lists come from coaching sites. Confirm against each exam's official notification.

- GATE General Aptitude: https://gate2026.iitg.ac.in/doc/GATE2026_Syllabus/GA_2026_Syllabus.pdf
- CLAT: https://consortiumofnlus.ac.in/clat-2026/ug-syllabus.html
- GRE: https://ets.org/gre/test-takers/general-test/prepare/content/quantitative-reasoning.html
- XAT: https://xatonline.in/assets/pdf/XAT-2026-Overview-2.pdf
- GMAT Data Insights: https://e-gmat.com/blogs/gmat-data-insights/
- IPMAT: https://www.imsindia.com/ipmat-syllabus/
- SSC CGL: https://satheessc.iitk.ac.in/sathee-ssc/ssc-exams/ssc-cgl/ssc-details/syllabus-of-exam
- IBPS PO: https://ibps.iitk.ac.in/sathee-bank-exam/exam-preparation-guide/ibps-po/mains-syllabus-and-pattern
- CUET General Test: https://cuet.iitk.ac.in/sathee-cuet/cuet-ug/general-test/english/syllabus
- TCS NQT: https://prepinsta.com/tcs-nqt/syllabus/ (no negative marking: https://www.tcsion.com/hub/national-qualifier-test/)
- SSC CHSL 2026 notice (15-minute sectional timer): https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_chsl_2026.pdf
- eLitmus negative marking: https://adda.elitmus.com/t/is-there-any-negative-marking/177
- RRB NTPC: https://competition.careers360.com/articles/rrb-ntpc-exam-pattern
- CSAT 2025 analysis: https://visionias.in/blog/prelims-pyqs/detailed-analysis-of-upsc-paper-2-csat-2025-2
- CDS and AFCAT: https://competition.careers360.com/articles/cds-exam-pattern, https://competition.careers360.com/articles/afcat-exam-pattern
- IPMAT Indore: https://www.pw.live/ipmat/exams/ipmat-exam-pattern-2025
- CAT 2025 DILR: https://www.imsindia.com/cat-2025-slot-1-analysis/
- GRE test structure: https://www.ets.org/gre/test-takers/general-test/prepare/test-structure.html
- eLitmus: https://faceprep.in/article/elitmus-syllabus-and-test-pattern-for-ph-test-face-prep/
- MNS B.Sc Nursing: https://www.collegedekho.com/articles/mns-general-intelligence-syllabus/
- AIIMS B.Sc Nursing: https://medicine.careers360.com/articles/aiims-bsc-nursing-syllabus
