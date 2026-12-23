# Data model

## Content files

```
src/data/
  topics.json               the catalogue (all 117 topics)
  achievements.json
  content/<topicId>.json    { topicId, concepts[], formulas[], levels[], questions[] }
  concepts/percentages.json   ┐
  formulas/percentages.json   │ split layout, used for the large reference topic.
  levels/percentages.json     │ Each file holds one of the four arrays.
  questions/percentages.json  ┘
```

Both layouts are loaded automatically and can be mixed.

## Topic

```json
{
  "id": "percentages",
  "name": "Percentages",
  "category": "arithmetic",
  "categoryName": "Arithmetic",
  "description": "…",
  "whyItMatters": "…",
  "glyph": "%",
  "colorToken": "arithmetic",
  "prerequisites": [],
  "sortOrder": 10,
  "contentStatus": "reference | core | seeded | planned",
  "active": true,
  "tags": []
}
```

A topic is "playable" when at least one level references it. Level ids are derived from the levels, not stored on the topic, so they can't drift apart.

`colorToken` maps to a CSS variable `--cat-<token>`: `arithmetic`, `algebra`, `geometry`, `combinatorics`, `data`, `reasoning`, `advanced`. `reasoning` (Logical Reasoning) is the only token with a separate light-theme value, a deeper cyan for contrast.

## Concept

```json
{ "id": "pct-reverse", "topicId": "percentages", "name": "Reverse percentage", "description": "…", "sortOrder": 9 }
```

Mastery is tracked per concept. Topic mastery is the average over all of a topic's concepts.

## Formula

```json
{
  "id": "pct-reverse",
  "topicId": "percentages",
  "conceptId": "pct-reverse",
  "kind": "formula | shortcut",
  "title": "Reverse percentage",
  "prompt": "A value is known AFTER a percentage change. How do you find the original?",
  "formula": "Original = New ÷ (1 ± r/100)",
  "variables": [{ "symbol": "r", "meaning": "the percentage change already applied" }],
  "explanation": "…",
  "example": "…",
  "commonMistake": "…",
  "applicationPrompt": "After a 20% discount an item costs ₹960. Which formula gives the marked price?",
  "tags": [],
  "difficulty": "easy | medium | complex"
}
```

`prompt` is the card front. `applicationPrompt` drives the "Apply" revision mode. Wrong options in "Recognise" and "Apply" modes are other cards, preferring the same topic and the same kind.

`commonMistake` also feeds the traps sheet (`#/sheet?kind=traps`), which lists every card's mistake by topic. Exam-strategy cards are not topic content: they live in `src/data/strategies.js`, each with a `check()` that recomputes its example.

`kind` is optional and defaults to `formula`. A `shortcut` is a faster route to an answer (a derived result, a mental-arithmetic trick) rather than the rule itself. Both kinds are revision cards and share everything else: flashcards, review scheduling, sync. The kind only decides where a card is listed: the Revise page can be limited to one kind, and the quick sheets (`#/sheet`) show formulas and shortcuts separately. A shortcut should always carry an `example` and a `commonMistake`, because the shortcut sheet shows them. It should also carry `useWhen` (the sign in a question that it fits) and `avoidWhen` (when it gives a wrong answer or saves no time): both or neither, at most 170 characters each, and on shortcuts only. Flashcards, the shortcut sheet and the printed summary show them.

## Level

```json
{
  "id": "percentages-level-6",
  "topicId": "percentages",
  "order": 6,
  "title": "Reverse Percentages",
  "description": "…",
  "type": "concept | formula_revision | formula_recognition | method_recognition | guided_practice | easy_practice | medium_practice | complex_practice | mixed_practice | challenge",
  "difficulty": "medium",
  "estimatedMinutes": 12,
  "prerequisiteLevelIds": ["percentages-level-5"],
  "conceptIds": ["pct-reverse"],
  "questionIds": ["percentages-q-141"],
  "questionQuery": { "topicId": "percentages", "difficulties": ["medium", "complex"], "count": 8, "preferUnseen": true },
  "formulaIds": [],
  "lesson": { "blocks": [] },
  "passCriteria": { "minimumAccuracy": 70, "minimumQuestionsAttempted": 5 },
  "timerSecondsPerQuestion": 75,
  "xpReward": 45
}
```

`order` is only the position on the ladder, so lessons can be added in the middle by renumbering it; ids never change. An added lesson takes the same prerequisite as the level after it, and no existing level may wait for it, so levels a learner has already opened stay open.

Which fields apply depends on `type`:

| Type | Uses |
| --- | --- |
| `concept` | `lesson.blocks` |
| `formula_revision` | `formulaIds`; pass with `passCriteria.minimumRecalled` |
| everything else | `questionIds` **or** `questionQuery` |

`questionQuery` lets mixed and challenge levels draw from the topic's pool instead of listing ids.

Clock figures: `{ type: "clock", hour: 3, minute: 40, hands: "both" }` draws a clock face with the hands at that time (the hour hand moves with the minutes). `hands` is `both` (default), `hour`, `minute` or `none`; use `none` when the hands would give the answer away.

Number-line figures: `{ type: "numberline", min: -5, max: 5, step?: 1, ranges: [{ from: -2, to: null, fromOpen: true }], points: [{ value: 3, label: "3", open?: false }] }`. A range is drawn as a band; `from: null` runs to −∞ and `to: null` to +∞; open ends are hollow dots, closed ends filled.

Dice figures: `{ type: "dice", views: [{ top: "1", front: "2", right: "3" }, ...] }` draws each view of one die as a cube showing its top, front and right faces (with the same slant as solid figures); `{ type: "dice", net: [[column, row, label], ...] }` draws a flat net of six squares (row 0 at the top), which must fold into a cube. Also give the views in the question's `context` as text, for screen readers and for checking.

Paper figures: `{ type: "paper", size: 4, folds: ["left", "top"], punches: ["D4"], unfolded?: true }` draws a square sheet ruled into size × size squares (columns A, B, ... from the left, rows 1, 2, ... from the top), one panel per fold with the moving half shaded and the fold line dashed, then the punched paper; `unfolded` adds the sheet opened out (for lessons, not for questions that ask where the holes are). Folds: `left`, `right`, `top`, `bottom` (half over the other half) and `diag`, `anti` (along a diagonal, last only). Every punch must lie on the folded paper and not on a diagonal fold line; `src/utils/reasoning/mirror.js` has the rules.

Class figures (Venn diagrams of classes): `{ type: "classes", panels: [{ label: "(a)", shape: "nested" }, ...] }` draws candidate diagrams two to a row, each with its label underneath (the options are then the labels; name the right one in the explanation as "option (b)" so they keep their order); `{ type: "classes", panels: [{ names: ["Women", "Mothers", "Doctors"], relations: { ab: "around", ac: "overlap", bc: "overlap" }, regions: { ac: 4, none: 35 } }] }` draws one labelled diagram with the classes placed by how each pair sits (`inside`: the first inside the second, `around`, `overlap`, `apart`) and a number or `"?"` in each region listed (keys as for Venn figures; `none` adds a box). Shapes and the rules are in `src/utils/reasoning/classes.js`.

Statistics figures: `{ type: "boxplot", axis: { min, max, step, minor?, label? }, plots: [{ label?, min, q1, median, q3, max, outliers? }] }` draws one to four box plots on a shared axis (min and max are the whisker ends; outliers are rings beyond them); `{ type: "scatter", x: { min, max, step, label }, y: { … }, points: [[x, y], …], line?: { intercept, slope, label? }, marks?: [{ x, y, label }] }` draws a scatter plot with an optional trend line, or with `panels: [{ label: "(a)", points }]` two to four small unnumbered plots; `{ type: "normal", mean?, sd?, shade?: [{ from, to }], bandLabels?, marks?: [{ z, label }] }` draws a bell curve marked at whole standard deviations, shading in z units (`null` for an open end). Checks are in `src/utils/stats/statsFigures.js`.

Pascal figures: `{ type: "pascal", rows: 7, highlight?: [[6, 3]], ring?: [[5, 2], [5, 3]], hidden?: [[7, 3]], labels?: true }` draws rows 0 to `rows` (2 to 12) of Pascal's triangle; cells are `[n, r]`, both counted from 0. Highlighted entries are tinted, ringed ones get a dashed ring (the two entries that add to the one below), hidden ones print "?", and `labels` writes "n = 0", "n = 1", … beside the rows. Hide an entry's mirror image too when the question asks for it, or symmetry gives it away. Checks are in `src/utils/binomial.js`.
Network figures: `{ type: "network", nodes: [{ id: "S", x: 0, y: 1.5, label?, ext?: { dir: "in", label: "40", side: "left" } }], links: [{ from: "S", to: "A", label?: "12", state?: "path" }] }` draws lettered nodes (labels up to 2 characters) on a grid (x 0 to 4, y 0 to 3, in halves) joined by one-way links, each with an arrowhead and its label (a capacity, cost, amount, a letter for an unknown, or `"?"`) in a pill at its middle. `ext` adds an arrow into the network (`in`) or out of it (`out`) on one side of a node, labelled at its far end. `state` marks a link: `path` (a route), `full`, `cut` (a bottleneck cut) or `off` (closed, dashed). The validator refuses crossing links, a link passing close to another node, overlapping labels and two links between one pair of nodes. Layout, checks and the solvers (maximum flow, minimum cut, cheapest route, route counts) are in `src/utils/reasoning/networks.js`.
Probability trees: `{ type: "probtree", stages?: ["Box", "Ball"], branches: [{ label: "Box I", p: "1/2", children: [{ label: "White", p: "3/5", mark: true }, …] }, …], products?: true }` draws a tree left to right with each branch's probability on it (a fraction as text, or `"?"` for the one asked). Branches out of a point add up to 1; every path has the same one to three levels, two to four branches per point, at most nine leaves and labels of at most 14 characters, so it reads on a phone. `mark` boxes leaves (the evidence in a Bayes question); `products` prints each path's product. Checks are in `src/utils/probability/probTree.js`.
Matrix figures: `{ type: "matrix", items: [{ label?: "A", scale?: "1/5", rows: [[2, -1], [0, 3]], det?: true }] }` draws one to four matrices side by side in square brackets (`det: true`: between vertical bars, a determinant), each printed as "label =" with an optional scalar in front; entries are whole numbers or short text such as `"k"` or `"x + 2"` (write minus as −). In options and explanations a matrix is written row by row, `[2, −1; 0, 3]`. Checks and the exact arithmetic are in `src/utils/matrices.js`.
Grid counting figures: `{ type: "countgrid", cols, rows, style?: "board" | "streets", checker?, labels?, rects?: [{ x, y, w, h, tone?: "outline" | "shade" }], path?: [[x, y], …], points?: [{ x, y, label, mark: "start" | "end" | "via" | "blocked" }] }` draws a board of unit squares (shaded like a chessboard with `checker`, columns and rows numbered with `labels`) or a street map with a dot at every crossing. Coordinates are crossings, x from 0 at the left and y from 0 at the bottom; a rectangle is given by its lower-left corner. A path goes one unit right or up per step and may not cross a `blocked` point. Checks are in `src/utils/combinatorics/countGrid.js`.
Timeline figures (time sequence): `{ type: "timeline", scale: "time", from: "09:40", to: "10:30", step: 10, marks: [{ at: "10:15", label: "Next bus", ask?: true }], spans?: [{ from, to, label }] }` draws a time axis (times "HH:MM" on a 24-hour clock; "29:25" is 5:25 a.m. the next day) with events marked above it, `ask` printing "?" for the time, and bracketed gaps below; `{ type: "timeline", scale: "day", cells: [{ caption: "yesterday", day?: "Thursday", ask?: true }] }` draws two to seven consecutive days with captions; `{ type: "timeline", scale: "date", from: 10, to: 20, heading?, rows: [{ label: "Ramesh", dates: [14, 15, 16] }] }` draws a date strip with each person's allowed dates shaded. Checks are in `src/utils/reasoning/timeSequence.js`.
Triangle figures (sine and cosine rules): `{ type: "triangle", sides: [a, b, c], names?: ["A", "B", "C"], sideLabels?: ["7", "?", ""], angleLabels?: ["60°", "", ""], base?: 0 | 1 | 2, circumcircle?: { label: "R" } }` draws a triangle to scale with side a opposite A (the longest side at the bottom unless `base` says otherwise), each label outside its side or inside its corner, a square at a right angle and an optional dashed circumcircle; `vertices: [[x, y], …]` instead of `sides` draws the corners where they are. `{ type: "triangle", ssa: { angle, adjacent, opposite, labels?: { angle, adjacent, opposite, height } } }` draws the ambiguous case: side `opposite` swung about C to meet the base in no, one or two points. A label that reads as a number ("8√2 cm", "45°") must be the true length or angle of the drawing. Checks are in `src/utils/triangleRules.js`.
Maxima and minima figures: `{ type: "feasible", x: { max, step, label? }, y: { max, step, label? }, constraints: [{ a, b, op: "<=" | ">=", c, label? }], objective?: { p, q, value, label? }, highlight?: [x, y], points?: [[x, y], …] }` draws the feasible region of a·x + b·y op c (one to five limits; x, y ≥ 0 are implied) shaded in the first quadrant, its boundary lines tagged ①, ②, … with the inequalities listed underneath and every corner labelled with its coordinates; an open region is cut at the frame. `objective` adds the dashed line p·x + q·y = value, `highlight` rings a corner and `points` dots whole-number points. `{ type: "parabola", a, b, c, x: { min, max, step }, y: { min, max, step }, range?: [lo, hi], vertex?: false, marks?: [{ x, label }], label? }` draws y = a·x² + b·x + c with the range drawn bold and the vertex marked. Checks are in `src/utils/optimisation/optimisationFigures.js`.

Figures figures (non-verbal reasoning): `{ type: "figures", layout: "series" | "analogy" | "odd" | "matrix" | "pattern", cells: [...], choices: [{ label: "(a)", parts: [...] }, ...] }` draws problem figures (a row with numbers, `1 : 2 :: 3 : ?`, a 3 × 3 or 2 × 2 grid with `cols`, or a square pattern in four quarters) above a labelled answer strip; `odd` has only `choices`. A cell is `{ parts: [{ shape, pos, size, rot, fill, flip, count }] }` or `{ missing: true }` (drawn as "?"); shapes, positions, sizes and fills are listed in `src/utils/reasoning/figures.js`, which also compares figures by what is drawn, re-solves each question from its pictures and checks the figure (inside its cell, no overlaps, turns that can be seen, no two answer figures alike). The options are the labels; name the right one in the explanation as "option (b)" so they keep their order.

Solid figures (3D): `{ type: "solid", parts: [{ shape: "cylinder", r: 7, h: 10, labels: { r: "7 cm", h: "10 cm" } }, { shape: "cone", r: 7, h: 24, labels: { l: "?" } }] }`. Parts stack from the bottom up on one axis. Shapes: `cube { a }`, `cuboid { l, b, h }` and `sphere { r }` on their own; `cylinder { r, h }`, `cone { r, h, down? }`, `hemisphere { r, down? }` and `frustum { R, r, h }` (R at the bottom, so R < r draws a bucket) in any sensible stack (`down` only on the bottom part: an ice-cream cone, a bowl). Flat-faced solids stand on their own on a `base` of `triangle` (equilateral, side a), `square` or `hexagon` (regular): `prism { base, a, h }` (also `base: "right-triangle"` with legs `a` and `b`), `pyramid { base, a, h }` (right and regular, apex above the centre) and `pyramid-frustum { base, a, b, h }` (top side b < a); their hidden edges are worked out and dashed. Sizes are the question's own numbers, so the drawing is to scale. Label keys per shape are listed in `src/utils/solidGeometry.js` (`d` is a space diagonal, `l` a slant height, of a cone or of a pyramid's face, `e` a pyramid's lateral edge); label only what the question gives, and use `"?"` only for the single length asked for.

Venn figures: `{ type: "venn", sets: ["Cricket", "Football"], universe: "50 students", regions: { a: 20, b: 15, ab: 8, none: "?" } }`. Two or three sets; region keys name the circles a region is inside (`a`, `b`, `c`, `ab`, `ac`, `bc`, `abc`) or `none`; each value is a count or `"?"`, and a region left out is drawn empty. Show only numbers the question already gives, and `"?"` only where the answer is that single region.

Diagram figures: arcs, sectors and shaded regions. Angles are bearings, in degrees clockwise from the top as seen on screen (0 = up, 90 = right), and `endAngle` must be greater than `startAngle` (use 270 → 360, not 270 → 0).
- `{ type: "arc", center, radius, startAngle, endAngle }` draws just the arc; `{ type: "sector", center, radius, startAngle, endAngle }` draws the slice (both radii and the arc).
- `shaded: [{ parts: [...], mode?, label?, labelAt? }]` shades a region with a light tint and hatching, under the outlines. Parts are `{ type: "polygon", points: [ids] }`, `{ type: "circle", center, radius }`, `{ type: "sector", center, radius, startAngle, endAngle }` and `{ type: "segment", center, radius, startAngle, endAngle }` (a circular segment: the arc and its chord). By default a spot is shaded when it lies inside an odd number of parts, so a square plus its inscribed circle shades the corners, two circles make a ring, and a square plus four corner sectors shades what the sectors leave. `mode: "intersect"` shades only where all parts overlap (the "leaf" of two quarter circles). `label` (for example `"?"`) is written at the point `labelAt`; a point can be `hidden: true` just to place it.
- Shade only the region the question is about, and never write its area on the figure.

Diagram figures: a `segment` shape may carry a `label` (for example "30 m" or "?"), drawn beside its middle; `labelOffset: [dx, dy]` in pixels moves it.

Charts: `type` is `bar`, `line`, `pie`, `combo` (each series has `kind: "bar"` or `"line"`, sharing one axis; at least one of each) or `radar` (one spoke per category, at least 3).

Lesson block types: `text` (title, body), `formula` (title, body, caption), `example` (title, body), `callout` (tone: `info`, `tip`, `warning` or `success`; body; warnings are shown as "Watch out"), `check` (questionId — an inline question), `simulation` (simulationId — an interactive simulation from `src/simulations/`), and `figure`, `table` or `chart` (title; a `figure`, `table` or `chart` in the same shape as a question's; body, which must explain it). A `text` block may add `topicLink` (a topic id) to show a button that opens that topic.

Levels unlock when all `prerequisiteLevelIds` are completed. Any level can be replayed.

## Question

Common fields:

```json
{
  "id": "percentages-q-141",
  "topicId": "percentages",
  "conceptId": "pct-reverse",
  "levelId": "percentages-level-6",
  "difficulty": "easy | medium | complex",
  "learningStage": "foundation | recognition | guided | independent | mixed | challenge",
  "type": "single_choice",
  "question": "A number becomes 500 after being increased by 25%. What was the original number?",
  "context": "optional preamble or worked solution to inspect",
  "table": { "caption": "…", "headers": ["…"], "rows": [["…"]] },
  "explanation": "…",
  "solutionSteps": ["…"],
  "formulaIds": ["pct-reverse"],
  "method": "…",
  "hints": [{ "level": 1, "text": "…" }, { "level": 2, "text": "…" }],
  "commonMistakes": ["…"],
  "tags": [],
  "estimatedSeconds": 55,
  "templateId": null,
  "source": "original",
  "version": 1,
  "active": true
}
```

Difficulty (how hard) and learning stage (how supported) are separate on purpose.

Type-specific fields:

| Type | Fields |
| --- | --- |
| `single_choice`, `formula_recognition`, `formula_selection`, `method_recognition`, `statement_evaluation`, `identify_error`, `next_step`, `estimate` | `options: [{id, text}]`, `correctAnswer: [id]` |
| `assertion_reason` | as above, plus `assertion`, `reason` |
| `multiple_choice` | `options`, `correctAnswer: [id, id, …]` (exact set required) |

**Option order.** Choice options are shown in a shuffled order that is fixed per question (seeded by its id and version), so write the right answer in any position. "None of these" style options stay last. Standard formats keep their order (data sufficiency, including the bank-mains three-statement options such as "Only I and II together are sufficient", "Only conclusion I follows", x-y comparison, Quantity A/B), as does any question whose solution names an option letter, or that sets `"fixedOptionOrder": true` (`src/services/optionOrder.js`).

**Generated ids.** `gen:<template>:<version>:<seed>` rebuilds a generated question exactly. A typed-answer template shown as a choice question (in SSC and bank mock papers) adds `:mc4` or `:mc5`, the number of close options.
| `numerical_input` | `answer: { value, tolerance, unit? }` — commas, spaces, ₹ and % in the typed answer are ignored |
| `match_following` | `pairs: [{ left, right }]` — right-hand values must be unique |
| `ordering` | `steps: [{ id, text }]` in the correct order; shown shuffled |
| `two_part` | `parts: [{ text, options: [text], answer }]`: exactly two parts, one column each, with the same options |
| `statement_table` | `parts` as above: two or more statements, usually with the options `Yes` and `No` |
| `fill_blanks` | `parts` as above: each `text` is a sentence with one blank, written `____` |

In the three types with `parts`, `answer` is the text of one of that part's options, and every part must be right for the question to be right.

Any question may also carry `sources: [{ title, text?, table? }]`, two or three of them, shown on tabs (multi-source reasoning), and a `table` may set `"sortable": true` to give it a "Sort by" menu.

Hints must be numbered 1…n and specific to the question.

## Learner progress (`localStorage: quantmaster:v1:progress`)

```text
schemaVersion, createdAt, updatedAt, lastActivityAt
xp            { total, byDay: { "YYYY-MM-DD": n } }
rankId
streak        { current, longest, lastPracticeDay, days: { "YYYY-MM-DD": { questions, correct, formulas, lessons, xp, sessions } } }
stats         { questionsAnswered, correctAnswers, hintsUsed, totalTimeSeconds, sessionsCompleted,
                formulasReviewed, formulaRecallCorrect, mistakesCorrected, conceptLessonsCompleted,
                timedChallengesCompleted, levelsCompleted, longestSessionQuestions,
                independentAfterGuided, perfectSessionBest }
topics        { [topicId]: { startedAt, lastVisitedAt, questionsAnswered, correctAnswers, currentLevelId, completedLevels } }
levels        { [levelId]: { status, attempts, bestAccuracy, questionsAnswered, completedAt, lastAttemptAt } }
concepts      { [conceptId]: { attempts, correctAttempts, hintedAttempts, totalTimeMs, lastAttemptedAt, lastCorrectAt,
                               lastSessionId, consecutiveCorrect, consecutiveIncorrect, masteryScore } }
formulas      { [formulaId | "concept:<id>"]: { lastReviewedAt, nextReviewAt, intervalDays, ladderStep, ease,
                               reviewCount, correctCount, incorrectCount, lapses, confidence, status } }
questions     { [questionId]: { attempts, correctAttempts, timesWrong, firstSeenAt, lastAttemptAt, lastResult,
                               lastHintsUsed, lastWrongSessionId, neededHints, resolved, mistakeType } }
achievements  { [id]: { unlockedAt } }
sessionLog    [ { id, at, mode, title, total, attempted, correct, accuracy, xp, topicId, levelId } ]  (last 60)
```

Individual attempts are kept separately under `quantmaster:v1:attempts` (last 1,500), used for weekly and difficulty charts.

Older saves are migrated on load by merging onto the current empty shape, so new fields appear with defaults.

## Relational shape (for a future database)

```text
topics, categories, levels, concepts, formulas,
questions, question_options, question_hints, question_tags,
user_progress, question_attempts, concept_mastery, formula_reviews,
achievements, user_achievements, daily_sessions
```

## Spreadsheet format

A topic can be exported to a workbook, edited and imported back (`npm run content:export` / `content:import`; how to use it is in [ADDING_CONTENT.md](ADDING_CONTENT.md)). One workbook per topic:

| Sheet | Columns |
| --- | --- |
| Topic | key, value (one row: `topicId`) |
| Concepts | id, name, description |
| Formulas | id, concept, kind, title, prompt, formula, explanation, example, commonMistake, applicationPrompt, variables, tags, difficulty |
| Levels | id, order, title, description, type, difficulty, minutes, xp, prerequisites, concepts, formulas, questions, queryDifficulties, queryCount, queryConcepts, queryPreferUnseen, minAccuracy, minAttempted, minRecalled, timerSeconds |
| Lessons | level, type, title, body, caption, tone, question |
| Questions | id, concept, level, difficulty, stage, type, question, context, optionA–optionE, correct, tolerance, unit, explanation, step1–step5, hint1–hint3, mistake1–mistake2, method, formulas, tags, seconds, active |

Every sheet except Topic also has an `extra` column: a JSON object merged over the row after its columns are read. It carries whatever the columns cannot (`table`, `chart`, `figure`, `pairs`, `steps`, `assertion`, `reason`), which is what makes the conversion exact: `fromSheets(toSheets(content))` gives back the same content for every topic, and a test holds it to that.

The conversion is `scripts/lib/contentSheet.js` (no file access, so it is tested directly); `sheetFiles.js` reads and writes `.xlsx` and `.csv`, and `topicFiles.js` reads and writes the topic's JSON in whichever layout it uses. On save, existing objects keep the key order they have in the file, so a commit shows only real changes.
