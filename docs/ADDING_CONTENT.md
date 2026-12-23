# Adding content

All content is JSON. You never need to touch application code to add a topic, level, formula or question. You can edit the JSON directly, or edit a topic in a spreadsheet and import it (next section); both end up as the same files.

After any change:

```bash
npm run validate-data
```

It reports broken references, unanswerable questions, duplicate ids, malformed hints and ambiguous matches. Fix every error; warnings are advisory.

## Edit content in a spreadsheet

Instead of editing JSON, you can edit a topic in Excel (or any program that opens `.xlsx`):

```bash
npm run content:export -- averages
```

This writes `content-sheets/averages.xlsx` (the folder is not committed). Edit it, save, then:

```bash
npm run content:import -- content-sheets/averages.xlsx
```

That is a dry run: it checks every row and lists what would be added, changed and removed, without saving anything. When it looks right:

```bash
npm run content:import -- content-sheets/averages.xlsx --write
```

`--write` saves into `src/data`, then runs the content validator. If the validator finds a problem, the files are put back exactly as they were. Afterwards run `npm run check` and commit as usual.

Other forms: `npm run content:export -- all` exports every topic; `npm run content:template` writes a small example workbook for a new topic (the topic must be in `topics.json` before you import it); adding `--csv` to an export writes a folder with one `.csv` per sheet, and `content:import` accepts that folder.

### The sheets

| Sheet | One row per | Notes |
| --- | --- | --- |
| Topic | (one row) | The topic's id. |
| Concepts | concept | Row order is the teaching order. |
| Formulas | formula or shortcut card | `kind`: blank for a formula, `shortcut` for a shortcut. `variables`: one per line in the cell, as `symbol = meaning`. |
| Levels | level | Row order is the level order. |
| Lessons | lesson block | `level` says which level it belongs to; blocks appear in row order. |
| Questions | question | Options in `optionA`–`optionE`, the answer in `correct`, steps, hints and mistakes in their own columns. |
| Guide | column | What every column means. Ignored on import. |

Every workbook's **Guide** sheet describes each column, so it is not repeated here. The essentials:

- **Options are shuffled when shown**, so the right answer can go anywhere (writing it first is fine). Set `fixedOptionOrder: true` only when the order is part of the question.
- **A new question needs only**: `concept`, `level`, `difficulty`, `type`, `question`, the options (or nothing, for `numerical_input`), `correct` and `explanation`. Leave `id` blank and it gets the next free `<topic>-q-NNN`.
- **`correct`** is the letter of the right option (`B`), several letters for `multiple_choice` (`A, C`), or the number for `numerical_input`.
- **A question joins its level automatically.** If a level's `questions` cell is blank, the level uses every question whose `level` is that level, in row order. Fill the cell in only to choose a different set or order.
- **Blank cells take sensible defaults**: a level's id is `<topic>-level-<order>`, its prerequisite is the level above (write `none` for no prerequisite), and a question's `stage` follows its difficulty.
- **Never change an id** that learners have already used: progress is stored by id. To retire a question, set `active` to `FALSE`.
- **`extra`** holds the parts that do not fit in columns (a question's `table`, `chart` or `figure`, matching `pairs`, ordering `steps`) as JSON, in the shapes given in [DATA_MODEL.md](DATA_MODEL.md). Leave it alone unless you are editing one of those.

Mistakes are reported by sheet and row, for example `Questions, row 16: correct answer "E" is not one of the options given`.

Two things to know about spreadsheet programs. Excel likes to turn `1/2` into a date, `3:4` into a time and `25%` into 0.25; the exported workbooks format the option and answer columns as Text to stop that, and the importer refuses a cell that became a date rather than guess. And CSV has no such protection, so prefer `.xlsx` when editing by hand.

## Add a simulation

Simulations live in code, not JSON, because each one is a small model: `src/simulations/<area>.js`, listed in `src/simulations/index.js`. The shape is described at the top of `src/simulations/core.js`:

- `controls`: sliders (`range`), choices (`choice`) and a "run again" button (`reroll`, for random experiments).
- `compute(values)`: returns the raw `numbers`, the `readouts` to show, the `plot` to draw (`xy`, `bars`, `clock`, `seesaw`, `chart`, `table`, `geometry`, `stack`, `numberlines`, `tree` and more, see `src/components/simPlots.js`) and one `insight` sentence about the current settings.
- `tasks`: two to four "Try this" challenges, each with a `check` and a `solution` (the settings "Show me" applies).

Then add its entry to `src/simulations/meta.js` (id, topic, title, summary, challenge ids): the app lists simulations from there without loading them, and a test fails if the two disagree.

`tests/simulations.test.js` runs every simulation at every corner of its settings, checks that each challenge's solution solves it and that the starting settings solve none, and holds the maths to the topic's formulas. Add a case there for the new one.

To show a simulation inside a lesson, add a block `{ "type": "simulation", "simulationId": "<id>" }` (in a spreadsheet: type `simulation`, id in the `simulation` column). Every simulation also appears on its topic page and on the Explore page automatically.

## Add a topic

1. **The catalogue entry** probably already exists in `src/data/topics.json` (all 117 current topics are there). If not, add one with a unique `id`, a `category` from `arithmetic | algebra | geometry | combinatorics | data | reasoning` (with the matching `colorToken`; `advanced` is a colour only), a short `glyph` and a `description`. Adding `whyItMatters` shows a callout on the topic page.
2. **The content** goes in one new file: `src/data/content/<topicId>.json`

```json
{
  "topicId": "trains",
  "concepts": [],
  "formulas": [],
  "levels": [],
  "questions": []
}
```

The topic becomes playable as soon as it has at least one level. Copy `content/time-and-work.json` as a template; it has every level type a normal topic uses.

A good default ladder:

| order | type | purpose |
| --- | --- | --- |
| 0 | `concept` | lesson with 1–2 inline checks |
| 1 | `formula_revision` | 3–6 formula cards |
| 2 | `easy_practice` | 3–5 one-step questions, one recognition question |
| 3 | `medium_practice` | 3–5 two-step questions |
| 4 | `complex_practice` | 2–3 multi-concept questions |
| 5 | `mixed_practice` | `questionQuery` over the whole topic |

Chain them with `prerequisiteLevelIds` pointing at the previous level.

## Add a level

Append to the topic's `levels` array with a unique id (convention `<topicId>-level-<n>`) and a unique `order`. Use either `questionIds` or a `questionQuery`:

```json
"questionQuery": {
  "topicId": "trains",
  "difficulties": ["medium", "complex"],
  "count": 8,
  "preferUnseen": true
}
```

For a timed challenge add `"timerSecondsPerQuestion": 60` — learners get an optional timed toggle.

## Teach a concept in full

Every concept should have a lesson: a `concept` level whose `conceptIds` include it. `npm run validate-data` prints how many do. `percentages` is the model to copy:

- Put the lesson just before the first level that practises it, with the same prerequisite as that level. Renumber `order`; never change an id, and never make an existing level wait for the new lesson.
- Teach from a small worked case before the rule, name the trap, and end each idea with a quick check (a new question whose `levelId` is the lesson).
- Give every shortcut a `useWhen` and an `avoidWhen`.
- Give a question an `examWay` when there is a faster route than its steps: one or two lines that end in the answer. The validator refuses one that does not state the keyed answer. Leave it out when the steps are already the quickest way.

Every topic meets this standard, and `tests/teachingDepth.test.js` keeps it so: a new concept needs a lesson, a new shortcut needs both lines, and at least a fifth of a topic's questions need an exam way.

A lesson can show a picture: a `figure`, `chart` or `table` block takes the same data as a question's, plus a `body` that says what to notice. Keep tables to four short columns, so they fit a phone. Never refer to an option by its place ("the first option"); the app shuffles options, so quote it instead.

While writing, `node scripts/validate-data.js --generators=none` checks the content alone in about a second. The full `npm run validate-data` also sweeps every question generator and takes minutes; `--generators=1/8` to `8/8` sweep it in slices that can run side by side.

Exam words in plain English, Hindi and Tamil are in `src/data/glossary.js`.

## Add a formula

```json
{
  "id": "trains-crossing",
  "topicId": "trains",
  "conceptId": "trains-length",
  "title": "Train crossing a platform",
  "prompt": "How far does a train travel to completely cross a platform?",
  "formula": "Distance = Train length + Platform length",
  "variables": [],
  "explanation": "The front must travel the platform's length, then the rest of the train must clear it.",
  "example": "150 m train, 250 m platform → 400 m",
  "commonMistake": "Using only the platform length.",
  "applicationPrompt": "A 150 m train crosses a 250 m platform. What distance does it cover?",
  "difficulty": "easy"
}
```

### Add a shortcut

A shortcut is the same card with `"kind": "shortcut"` (in a spreadsheet, the `kind` column on the Formulas sheet). Use it for a faster route to an answer, not for the rule itself: "two discounts of a% and b% equal a + b − ab/100 %", "65² is 6 × 7 followed by 25".

- `prompt`: the situation in which the shortcut applies, as a question.
- `formula`: the shortcut itself, short enough to read at a glance. Line breaks are kept.
- `example`: one worked example with real numbers. Required in practice: the shortcut sheet shows it, and a shortcut without an example is hard to trust. Work the numbers out before you commit them.
- `commonMistake`: the usual slip.

Shortcuts appear in the shortcut sheet and under "Shortcuts" on the topic page, and can be revised as flashcards on their own. They are not added to a topic's Formula Revision level unless you list their ids there.

Write `prompt` as a question the learner can try to answer from memory. It's the front of the card.

## Add a question

Minimal single-choice question:

```json
{
  "id": "trains-q-001",
  "topicId": "trains",
  "conceptId": "trains-length",
  "levelId": "trains-level-2",
  "difficulty": "easy",
  "learningStage": "independent",
  "type": "single_choice",
  "question": "A 150 m train passes a pole in 10 seconds. What is its speed?",
  "options": [
    { "id": "a", "text": "10 m/s" },
    { "id": "b", "text": "15 m/s" },
    { "id": "c", "text": "25 m/s" },
    { "id": "d", "text": "54 m/s" }
  ],
  "correctAnswer": ["b"],
  "explanation": "Passing a pole means covering the train's own length: 150 ÷ 10 = 15 m/s.",
  "solutionSteps": ["Distance = train length = 150 m.", "Speed = 150 ÷ 10 = 15 m/s."],
  "formulaIds": ["trains-crossing"],
  "method": "Distance is the train's length when passing a point.",
  "hints": [
    { "level": 1, "text": "What distance does the train cover to pass a single pole?" },
    { "level": 2, "text": "Its own length — 150 m." }
  ],
  "commonMistakes": ["Adding a platform length that isn't there."],
  "tags": ["basic"],
  "estimatedSeconds": 40,
  "source": "original",
  "version": 1,
  "active": true
}
```

Then add its id to a level's `questionIds` (or make sure a `questionQuery` level covers its topic). The validator warns about unreachable questions.

See [DATA_MODEL.md](DATA_MODEL.md) for the extra fields each question type needs.

### Question sets (one chart or caselet, several questions)

Exam papers print one chart, table, caselet or puzzle and ask 4 to 5 questions on it. To write a set, give each question **exactly the same** `context` and `chart`, `table` or `figure`, and keep them in the order you want them asked. A set can also share `sources` (two or three passages or tables on tabs). Questions of one topic that share a stimulus become a set when the topic loads (`src/utils/questionSets.js`): a chart, table or figure always counts; text alone counts from 120 characters, so a short shared instruction such as "Answer the question." does not. Sets stay together, in order, in practice sessions, mock papers and worksheets (where the shared data is printed once), and "Question set" on the topic page practises one. Bank mock sections marked `sets` in `src/mock/patterns.js` take whole sets of five, so a set of at least five questions can appear there. `npm run validate-data` counts the authored sets.

## Quality checklist

The validator can't check the maths. Before committing a question:

- Work the answer out independently and substitute it back into the question.
- Make each distractor a *specific* plausible error (wrong base, forgot to halve, added percentages), and name those errors in `commonMistakes`.
- Hints escalate: which concept → which formula → first step. Never "think carefully".
- `explanation` says *why*, not just the result.
- Match `difficulty` to reasoning depth, not to the size of the numbers:
  - **easy**: one idea, one or two steps, about 30 to 45 seconds;
  - **medium**: two or three steps, about a minute;
  - **complex**: three or more steps, 1 to 2 minutes (the bank mains and SSC level);
  - **hard** (CAT): two or more concepts joined in one question, at least four solution steps, 100 to 200 seconds. The validator checks this tier: at least two `formulaIds`, `estimatedSeconds` from 100 to 200, and (for written questions) at least four `solutionSteps`. Hard questions stay out of everyday practice; they appear in CAT papers (`atLeast: { hard: n }` in `src/mock/patterns.js`) and from "Hard (CAT)" on the topic page.
- For `match_following`, every right-hand value must be unique.
- `npm test` also checks every question accepts its own stated answer.

Printables pick from the content automatically: a topic's one-page summary takes its `core` cards first, its traps from `commonMistake`, and its examples from single-choice and typed questions with at least two `solutionSteps`, so those fields show up on paper too. Exam-day advice for a mock pattern lives in `src/data/examKits.js`; a test checks it names every section of the pattern.

## Add a question generator (template)

Authored questions teach; generators give unlimited practice on the same concept. A template is code (not JSON) because it has to compute and verify an answer. Templates live in `src/generators/templates/*.js` and are listed in `src/generators/index.js`.

```js
{
  id: 'tsd-basic-speed',          // stable; part of every generated question id
  version: 1,                      // bump when the maths or wording changes
  topicId: 'time-speed-distance',
  conceptId: 'tsd-relation',
  difficulty: 'easy',
  type: 'single_choice',           // or 'numerical_input'
  formulaIds: ['tsd-basic'],
  answerDecimals: 0,               // the correct answer must be this clean
  formatValue: (value) => format.kmh(value),

  params(rng) {                    // pick numbers; return null to reject a seed
    const t = rng.int(2, 8);
    const speed = rng.int(3, 15) * 5;
    return { t, d: speed * t };
  },
  answer: ({ d, t }) => d / t,
  distractors: ({ d, t }) => [      // each one a real, named mistake
    { value: d * t, why: 'multiplied instead of dividing' },
    { value: t / d, why: 'inverted the ratio' },
    { value: d - t, why: 'subtracted' }
  ],
  verify: ({ d, t }, value) => nearlyEqual(value * t, d),   // an INDEPENDENT check
  render: ({ d, t }, { fmt }) => ({
    question: `A car covers ${d} km in ${t} hours. What is its speed?`,
    explanation: `Speed = ${d} ÷ ${t} = ${fmt(d / t)}.`,
    solutionSteps: ['…'],
    method: 'Distance ÷ time.',
    hints: ['…', '…'],
    commonMistakes: ['…']
  })
}
```

Rules the engine enforces before anyone sees a question:

- `verify` must confirm the answer by a different route than `answer` — substitute it back, simulate it step by step, or brute-force count. If they disagree, the seed is discarded.
- The answer must be finite and within `answerDecimals`.
- There must be at least three distractors that are valid, non-negative and display differently from the answer.
- No rendered text may contain `NaN`, `undefined` or `Infinity`.

Then run `npm run validate-data` (400 seeds per template, reports valid-seed rate and variety) and `npm test` (300 seeds per template, checks options, marking and exact rebuild from the id). Aim for a valid-seed rate above 30% — if it is lower, construct the numbers so they are clean by design rather than rejecting most seeds.

### A generated set

A set generator (`src/generators/templates/questionSets.js`) builds one stimulus and asks several questions on it. `shared(rng)` makes the data, `stimulus(shared)` turns it into the `context` and `chart`, `table` or `figure` every question shows, and each part is an ordinary template without `params`: an optional `pick(shared, rng)` adds what that part asks about, and its `render` gives the question, not the stimulus. `defineSet` (`src/generators/sets.js`) turns the parts into templates of their own (`<set>.<key>`), so each is validated and rebuilt from its id like any other, and `generateSet(id)` builds all of them from one seed. A part must not be answerable from a single printed clue; pick its subject with that in mind. The validator builds every set on 25 seeds and checks that the parts share one stimulus and one set id.

A set whose data is slow to build (the eight-floor puzzle in `bankTypes.js` searches for a unique, minimal clue list, about 0.1 s) can set `cache: true`, so its parts reuse the data built for a seed, and `heavy: true`, so the validator and the tests check it on fewer seeds (40 and 30 instead of 400 and 300). Mark a template heavy only when it is slow; the light checks find fewer mistakes.

**Changing a template:** bump `version`. Generated questions saved in learners' progress under the old version are then treated as unavailable instead of silently changing.

## Deactivating content

Set `"active": false` on a question or topic to hide it without deleting it.
