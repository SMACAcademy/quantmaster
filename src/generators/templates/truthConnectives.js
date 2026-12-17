/**
 * Truth-tellers, liars and logical connectives (utils/reasoning/truthLogic.js).
 *
 *   tc-gen-three     three speakers, each a truth-teller or a liar, one statement
 *                    each; exactly one world fits; who tells the truth?
 *   tc-gen-culprit   four suspects, one statement each, and exactly one of them
 *                    lying (or exactly one telling the truth); who did it?
 *   tc-gen-follows   an if-then, only-if, unless or either-or statement; which of
 *                    four if-then sentences must be true?
 *   tc-gen-pair      the CAT/CSAT main statement with A–D; which ordered pair
 *                    follows?
 *
 * Puzzles are built and solved by reading every claim in every world
 * (consistentWorlds); `verify` solves them again from the whole puzzle as one
 * propositional formula (worldsByFormula). Connective questions are built with
 * truth-table entailment over every reading of the statement; `verify` checks
 * them again against a hand-written table of the rows each wording allows.
 */

import {
  allWorlds,
  checkWorld,
  claimText,
  consistentWorlds,
  counterexample,
  follows,
  groupText,
  ofType,
  pairFollows,
  relatives,
  rowText,
  ruleText,
  statementLine,
  statementText,
  whyNot,
  worldKey,
  worldsByFormula
} from '../../utils/reasoning/truthLogic.js';

const TOPIC = 'truth-and-connectives';
const NAMES = ['Arjun', 'Bhanu', 'Charu', 'Dilip', 'Esther', 'Gopi', 'Hema', 'Irfan', 'Janani', 'Karthik', 'Leena', 'Nikhil', 'Oviya', 'Prakash', 'Rukmini', 'Selvam'];
const DEEDS = [
  { did: 'broke the window', didNot: 'did not break the window' },
  { did: 'ate the cake', didNot: 'did not eat the cake' },
  { did: 'hid the remote', didNot: 'did not hide the remote' },
  { did: 'spilled the ink', didNot: 'did not spill the ink' },
  { did: 'took the umbrella', didNot: 'did not take the umbrella' }
];
const TL = ['truth', 'liar'];
const typeWord = { truth: 'truth-teller', liar: 'liar' };

/* ------------------------------ three speakers ------------------------------ */

function speakerClaim(rng, s, n) {
  const others = Array.from({ length: n }, (_, i) => i).filter((i) => i !== s);
  const o = rng.pick(others);
  const kinds = [
    () => ({ t: 'is', who: o, type: rng.pick(TL) }),
    () => ({ t: 'same', a: s, b: o }),
    () => ({ t: 'diff', a: s, b: o }),
    () => ({ t: 'same', a: others[0], b: others[1] }),
    () => ({ t: 'diff', a: others[0], b: others[1] }),
    () => ({ t: 'count', type: rng.pick(TL), op: 'eq', k: rng.int(1, 2) }),
    () => ({ t: 'count', type: rng.pick(TL), op: rng.pick(['ge', 'le']), k: rng.int(1, 2) })
  ];
  return rng.pick(kinds)();
}

export function makeThree(rng) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const people = rng.shuffle(NAMES).slice(0, 3);
    const puzzle = { people, types: TL, statements: [0, 1, 2].map((s) => ({ speaker: s, claims: [speakerClaim(rng, s, 3)] })) };
    const lines = puzzle.statements.map((s) => statementLine(puzzle, s));
    if (new Set(lines.map((x) => x.slice(x.indexOf(':')))).size < 3) continue;
    const ws = consistentWorlds(puzzle);
    if (ws.length !== 1) continue;
    return { puzzle, world: ws[0] };
  }
  return null;
}

/** The other worlds, nearest first (fewest people changed): the wrong options, in the order the engine takes them. */
function wrongWorlds(puzzle, world) {
  const right = worldKey(world);
  const changed = (w) => w.types.filter((t, i) => t !== world.types[i]).length;
  return allWorlds(puzzle)
    .filter((w) => worldKey(w) !== right)
    .sort((x, y) => changed(x) - changed(y));
}

/* ------------------------------ who did it ------------------------------ */

export function makeCulprit(rng) {
  for (let attempt = 0; attempt < 300; attempt++) {
    const people = rng.shuffle(NAMES).slice(0, 4);
    const all = [0, 1, 2, 3];
    const claim = (s) => {
      const others = all.filter((i) => i !== s);
      const pair = rng.shuffle(others).slice(0, 2).sort((x, y) => x - y);
      return rng.pick([() => ({ t: 'did', who: rng.pick(others) }), () => ({ t: 'didNot', who: rng.pick(all) }), () => ({ t: 'oneOf', a: pair[0], b: pair[1] })])();
    };
    const rule = rng.chance(0.7) ? { t: 'count', type: 'liar', op: 'eq', k: 1 } : { t: 'count', type: 'truth', op: 'eq', k: 1 };
    const puzzle = { people, types: TL, deed: rng.pick(DEEDS), rules: [rule], statements: all.map((s) => ({ speaker: s, claims: [claim(s)] })) };
    const ws = consistentWorlds(puzzle);
    if (ws.length !== 1) continue;
    // Not given away: nobody who turns out truthful simply names the culprit as a confession.
    if (puzzle.statements.some((s) => s.claims[0].t === 'did' && s.claims[0].who === s.speaker)) continue;
    return { puzzle, world: ws[0] };
  }
  return null;
}

/** False statements if suspect j did it (one statement each). */
const liesIf = (puzzle, j) => checkWorld(puzzle, { types: puzzle.people.map(() => 'truth'), culprit: j }).statements.filter((s) => !s.values[0]).length;

/* ------------------------------ connectives ------------------------------ */

/**
 * Natural main statements over two atoms. `rows` lists, independently of the
 * formula code, the (P, Q) rows each reading allows, for verify().
 */
const BANK = [
  { atoms: { P: { yes: 'it rains', no: 'it does not rain' }, Q: { yes: 'the picnic is called off', no: 'the picnic is not called off' } }, main: { form: 'if', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } },
  { atoms: { P: { yes: 'the price rises', no: 'the price does not rise' }, Q: { yes: 'sales grow', no: 'sales do not grow' } }, main: { form: 'if', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: true } } },
  { atoms: { P: { yes: 'Nila practises daily', no: 'Nila does not practise daily' }, Q: { yes: 'Nila wins the race', no: 'Nila does not win the race' } }, main: { form: 'onlyIf', a: { atom: 'Q', neg: false }, b: { atom: 'P', neg: false } } },
  { atoms: { P: { yes: 'the plant flowers', no: 'the plant does not flower' }, Q: { yes: 'the plant gets sunlight', no: 'the plant does not get sunlight' } }, main: { form: 'onlyIf', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } },
  { atoms: { P: { yes: 'the train leaves on time', no: 'the train does not leave on time' }, Q: { yes: 'it is foggy', no: 'it is not foggy' } }, main: { form: 'unless', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } },
  { atoms: { P: { yes: 'the library is open', no: 'the library is not open' }, Q: { yes: 'it is Sunday', no: 'it is not Sunday' } }, main: { form: 'unless', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } },
  { atoms: { P: { yes: 'the battery is flat', no: 'the battery is not flat' }, Q: { yes: 'the fuse has blown', no: 'the fuse has not blown' } }, main: { form: 'either', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } },
  { atoms: { P: { yes: 'Kavya takes the bus', no: 'Kavya does not take the bus' }, Q: { yes: 'Kavya walks to school', no: 'Kavya does not walk to school' } }, main: { form: 'either', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } },
  { atoms: { P: { yes: 'the dog barks', no: 'the dog does not bark' }, Q: { yes: 'the baby wakes up', no: 'the baby does not wake up' } }, main: { form: 'if', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } },
  { atoms: { P: { yes: 'the road is repaired', no: 'the road is not repaired' }, Q: { yes: 'the bus service starts', no: 'the bus service does not start' } }, main: { form: 'onlyIf', a: { atom: 'Q', neg: false }, b: { atom: 'P', neg: false } } },
  { atoms: { P: { yes: 'the river floods', no: 'the river does not flood' }, Q: { yes: 'the bridge is closed', no: 'the bridge is not closed' } }, main: { form: 'if', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } },
  { atoms: { P: { yes: 'the gate is locked', no: 'the gate is not locked' }, Q: { yes: 'the guests enter', no: 'the guests do not enter' } }, main: { form: 'if', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: true } } },
  { atoms: { P: { yes: 'the umpires arrive', no: 'the umpires do not arrive' }, Q: { yes: 'the match starts', no: 'the match does not start' } }, main: { form: 'onlyIf', a: { atom: 'Q', neg: false }, b: { atom: 'P', neg: false } } },
  { atoms: { P: { yes: 'the loan is approved', no: 'the loan is not approved' }, Q: { yes: 'the papers are complete', no: 'the papers are not complete' } }, main: { form: 'onlyIf', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } },
  { atoms: { P: { yes: 'the concert goes ahead', no: 'the concert does not go ahead' }, Q: { yes: 'the singer falls ill', no: 'the singer does not fall ill' } }, main: { form: 'unless', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } },
  { atoms: { P: { yes: 'the flight lands at Chennai', no: 'the flight does not land at Chennai' }, Q: { yes: 'the weather is bad', no: 'the weather is not bad' } }, main: { form: 'unless', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } },
  { atoms: { P: { yes: 'the tap is leaking', no: 'the tap is not leaking' }, Q: { yes: 'the pipe has burst', no: 'the pipe has not burst' } }, main: { form: 'either', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } },
  { atoms: { P: { yes: 'the guard was asleep', no: 'the guard was not asleep' }, Q: { yes: 'the alarm was switched off', no: 'the alarm was not switched off' } }, main: { form: 'either', a: { atom: 'P', neg: false }, b: { atom: 'Q', neg: false } } }
];

/** The rows (P, Q) each reading of a statement allows, written out by hand: the independent check. */
function allowedRows(s) {
  const val = (l, row) => (l.neg ? !row[l.atom] : row[l.atom]);
  const rows = [
    { P: true, Q: true },
    { P: true, Q: false },
    { P: false, Q: true },
    { P: false, Q: false }
  ];
  const tests = {
    if: [(x, y) => !(x && !y)],
    onlyIf: [(x, y) => !(x && !y)],
    unless: [(x, y) => x || y],
    either: [(x, y) => x || y, (x, y) => x !== y]
  }[s.form];
  return tests.map((t) => rows.filter((row) => t(val(s.a, row), val(s.b, row))));
}

/** Every "if x, y" with x a literal of one atom and y a literal of the other. */
function conditionals() {
  const out = [];
  for (const [x, y] of [
    ['P', 'Q'],
    ['Q', 'P']
  ]) {
    for (const xn of [false, true]) for (const yn of [false, true]) out.push({ form: 'if', a: { atom: x, neg: xn }, b: { atom: y, neg: yn } });
  }
  return out;
}

/** The name of a conditional relative to the main rule, if it is one of the family. */
function relation(main, c) {
  const arrow = main.form === 'unless' ? { a: { ...main.b, neg: !main.b.neg }, b: main.a } : main.form === 'either' ? null : { a: main.a, b: main.b };
  if (!arrow) return null;
  const rel = relatives(arrow.a, arrow.b);
  const same = (s, t) => s.a.atom === t.a.atom && s.a.neg === t.a.neg && s.b.atom === t.b.atom && s.b.neg === t.b.neg;
  return ['statement', 'contrapositive', 'converse', 'inverse'].find((k) => same(rel[k], c)) || null;
}

const lower = (text) => text.charAt(0).toLowerCase() + text.slice(1);
const unquote = (text) => text.replace(/\.$/, '');

function whyWrong(atoms, premises, c) {
  const row = counterexample(premises, c);
  return row ? `it can be that ${rowText(atoms, row)}, which the statement allows but this sentence rules out` : 'it does not follow';
}

const LETTERS = ['A', 'B', 'C', 'D'];
const pairLits = () => [
  { atom: 'P', neg: false },
  { atom: 'Q', neg: false },
  { atom: 'P', neg: true },
  { atom: 'Q', neg: true }
];
const allPairs = () => LETTERS.flatMap((x, i) => LETTERS.map((y, j) => [i, j]).filter(([, j]) => j !== i)).map(([i, j]) => [i, j]);

/* ------------------------------ templates ------------------------------ */

export const truthConnectiveTemplates = [
  {
    id: 'tc-gen-three',
    version: 1,
    topicId: TOPIC,
    conceptId: 'tc-types',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['tc-case-f', 'tc-self-f'],
    formatValue: (v) => v,
    estimatedSeconds: 75,
    params(rng) {
      return makeThree(rng);
    },
    answer: ({ puzzle, world }) => groupText(puzzle, ofType(world, 'truth')),
    distractors: ({ puzzle, world }) => wrongWorlds(puzzle, world).map((w) => ({ value: groupText(puzzle, ofType(w, 'truth')), why: whyNot(puzzle, w) })),
    verify: ({ puzzle }, value) => {
      const ws = worldsByFormula(puzzle);
      return ws.length === 1 && groupText(puzzle, ofType(ws[0], 'truth')) === value;
    },
    render({ puzzle, world }, { fmt }) {
      const check = checkWorld(puzzle, world);
      const steps = puzzle.statements.map((s, k) => `${puzzle.people[s.speaker]} is a ${typeWord[world.types[s.speaker]]}: "${claimText(puzzle, s.claims[0], s.speaker)}" is ${check.statements[k].values[0] ? 'true' : 'false'}, as it must be.`);
      const others = wrongWorlds(puzzle, world)
        .slice(0, 3)
        .map((w) => ({ text: groupText(puzzle, ofType(w, 'truth')), why: whyNot(puzzle, w) }));
      const answer = fmt(groupText(puzzle, ofType(world, 'truth')));
      return {
        question: `Each of three people is either a truth-teller (always tells the truth) or a liar (always lies).\n${puzzle.statements.map((s) => statementLine(puzzle, s)).join('\n')}\nWho is a truth-teller?`,
        explanation: `Only one of the 8 possible worlds fits every statement. ${steps.join(' ')} So the truth-tellers: ${answer}. ${others.map((o) => `"${o.text}" fails: ${o.why}`).join(' ')}`,
        solutionSteps: [...steps, `Every other world makes some speaker say what their type cannot.`],
        method: 'Assume one speaker is a truth-teller, follow what that forces, and drop any case that contradicts itself.',
        hints: [`Suppose ${puzzle.people[0]} tells the truth. What does that make the person ${puzzle.people[0]} talks about?`, 'Test the case you reach against every statement, then try the opposite assumption.'],
        commonMistakes: ['Stopping at the first world that fits two statements without checking the third.', 'Forgetting that "X and I are of the same type" makes X a truth-teller whoever says it.']
      };
    }
  },
  {
    id: 'tc-gen-culprit',
    version: 1,
    topicId: TOPIC,
    conceptId: 'tc-culprit',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['tc-onelie-f', 'tc-sc-contradict'],
    formatValue: (v) => v,
    estimatedSeconds: 75,
    params(rng) {
      return makeCulprit(rng);
    },
    answer: ({ puzzle, world }) => puzzle.people[world.culprit],
    distractors: ({ puzzle, world }) => puzzle.people.map((name, j) => ({ j, name })).filter(({ j }) => j !== world.culprit).map(({ j, name }) => ({ value: name, why: `${liesIf(puzzle, j)} false statements` })),
    verify: ({ puzzle }, value) => {
      const ws = worldsByFormula(puzzle);
      return ws.length === 1 && puzzle.people[ws[0].culprit] === value;
    },
    render({ puzzle, world }) {
      const rule = puzzle.rules[0];
      const need = rule.type === 'liar' ? 1 : puzzle.people.length - 1;
      const falseText = (k) => `${k} false statement${k === 1 ? '' : 's'}`;
      const culprit = puzzle.people[world.culprit];
      const liars = ofType(world, 'liar').map((i) => puzzle.people[i]);
      return {
        question: `One of four friends ${puzzle.deed.did}. ${ruleText(puzzle, rule)} Each makes one statement:\n${puzzle.statements.map((s) => statementLine(puzzle, s)).join('\n')}\nWho ${puzzle.deed.did}?`,
        explanation: `Try each friend as the culprit and count the false statements. ${puzzle.people.map((name, j) => `If ${name} did it: ${falseText(liesIf(puzzle, j))}.`).join(' ')} The puzzle says exactly ${need} ${need === 1 ? 'statement is' : 'statements are'} false (${rule.type === 'liar' ? 'one liar' : 'one truth-teller, so three liars'}), which happens only when ${culprit} did it. ${liars.length === 1 ? `${liars[0]} is the one lying.` : `${liars.join(', ')} are lying.`} Each other name gives the wrong number of false statements.`,
        solutionSteps: [...puzzle.people.map((name, j) => `If ${name} did it: ${falseText(liesIf(puzzle, j))}.`), `Only ${culprit} gives exactly ${falseText(need)}.`],
        method: 'Make each suspect the culprit in turn and count the false statements.',
        hints: ['Look for two statements that cannot both be true.', `Try each suspect as the culprit: how many statements are false? You need ${need}.`],
        commonMistakes: ['Assuming the person who is lying must be the culprit.', 'Reading "Either X or Y did it" as true when neither did.']
      };
    }
  },
  {
    id: 'tc-gen-follows',
    version: 1,
    topicId: TOPIC,
    conceptId: 'tc-conditionals',
    difficulty: 'easy',
    type: 'single_choice',
    formulaIds: ['tc-contra-f', 'tc-onlyif-f', 'tc-either-f'],
    formatValue: (v) => v,
    estimatedSeconds: 45,
    params(rng) {
      const item = rng.pick(BANK);
      const mainText = statementText(item.atoms, item.main);
      const cands = conditionals().filter((c) => statementText(item.atoms, c) !== mainText);
      const yes = cands.filter((c) => follows([item.main], c) === 'yes');
      const no = cands.filter((c) => follows([item.main], c) === 'no');
      if (!yes.length || no.length < 3) return null;
      // Put the converse and inverse among the wrong options when they exist: they are the classic traps.
      const traps = no.filter((c) => ['converse', 'inverse'].includes(relation(item.main, c)));
      const rest = rng.shuffle(no.filter((c) => !traps.includes(c)));
      return { atoms: item.atoms, main: item.main, right: rng.pick(yes), wrong: [...traps, ...rest].slice(0, 3) };
    },
    answer: ({ atoms, right }) => statementText(atoms, right),
    distractors: ({ atoms, main, wrong }) => wrong.map((c) => ({ value: statementText(atoms, c), why: relation(main, c) || whyWrong(atoms, [main], c) })),
    verify: ({ atoms, main, right, wrong }, value) => {
      // Re-solve from the hand-written row tables: the right sentence holds in every allowed row of every reading,
      // each wrong one fails in some allowed row of every reading.
      const val = (l, row) => (l.neg ? !row[l.atom] : row[l.atom]);
      const holds = (c, row) => !val(c.a, row) || val(c.b, row);
      const readings = allowedRows(main);
      const sure = (c) => readings.every((rows) => rows.every((row) => holds(c, row)));
      const never = (c) => readings.every((rows) => rows.some((row) => !holds(c, row)));
      return sure(right) && wrong.every(never) && statementText(atoms, right) === value;
    },
    render({ atoms, main, right, wrong }, { fmt }) {
      const mainText = statementText(atoms, main);
      const rel = relation(main, right);
      const arrow =
        main.form === 'unless'
          ? `"Unless" means "if not": ${lower(unquote(statementText(atoms, { form: 'if', a: { ...main.b, neg: !main.b.neg }, b: main.a })))}.`
          : main.form === 'onlyIf'
            ? `"Only if" gives the arrow: ${lower(unquote(statementText(atoms, { form: 'if', a: main.a, b: main.b })))}.`
            : main.form === 'either'
              ? `"Either … or" means at least one: if one side is false, the other is true.`
              : 'The statement is an if-then arrow; it is broken only when the "if" part holds and the "then" part fails.';
      const wrongs = wrong.map((c) => {
        const r = relation(main, c);
        return `"${unquote(statementText(atoms, c))}" ${r ? `is the ${r}, and ` : ''}fails: ${whyWrong(atoms, [main], c)}.`;
      });
      return {
        question: `Given: "${mainText}" Which of the following must be true?`,
        explanation: `${arrow} So "${unquote(fmt(statementText(atoms, right)))}" must be true${rel && rel !== 'statement' ? ` (it is the ${rel})` : ''}. ${wrongs.join(' ')}`,
        solutionSteps: [arrow, `"${unquote(statementText(atoms, right))}" is broken only by a situation the statement already rules out.`, 'Each other option is broken by a situation the statement allows.'],
        method: 'Rewrite the statement as an arrow; only the arrow and its contrapositive are certain.',
        hints: ['Write the statement as "if …, then …".', 'Which single situation breaks it? An option that is broken by any other situation does not follow.'],
        commonMistakes: ['Choosing the converse or the inverse.', 'Reading "unless" as "if and only if not", or "either … or" as "exactly one".']
      };
    }
  },
  {
    id: 'tc-gen-pair',
    version: 1,
    topicId: TOPIC,
    conceptId: 'tc-either',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['tc-pairs-f', 'tc-contra-f'],
    formatValue: (v) => v,
    estimatedSeconds: 60,
    params(rng) {
      const item = rng.pick(BANK);
      // The four statements in a random order (papers print P, Q, not P, not Q in any order).
      const lits = rng.shuffle(pairLits());
      const pairs = allPairs().filter(([i, j]) => lits[i].atom !== lits[j].atom);
      const yes = pairs.filter(([i, j]) => pairFollows(item.main, lits[i], lits[j]) === 'yes');
      const no = pairs.filter(([i, j]) => pairFollows(item.main, lits[i], lits[j]) === 'no');
      if (!yes.length || no.length < 3) return null;
      return { atoms: item.atoms, main: item.main, lits, right: rng.pick(yes), wrong: rng.shuffle(no).slice(0, 3) };
    },
    answer: ({ right }) => `${LETTERS[right[0]]}${LETTERS[right[1]]}`,
    distractors: ({ wrong }) => wrong.map(([i, j]) => ({ value: `${LETTERS[i]}${LETTERS[j]}`, why: 'the first does not make the second certain' })),
    verify: ({ main, lits, right, wrong }, value) => {
      const val = (l, row) => (l.neg ? !row[l.atom] : row[l.atom]);
      // In every reading: some allowed row has X, every allowed row with X has Y, and Y is not already certain.
      const validIn = (rows, [i, j]) => rows.some((r) => val(lits[i], r)) && rows.filter((r) => val(lits[i], r)).every((r) => val(lits[j], r)) && !rows.every((r) => val(lits[j], r));
      const readings = allowedRows(main);
      const sure = (p) => readings.every((rows) => validIn(rows, p));
      const never = (p) => readings.every((rows) => !validIn(rows, p));
      return sure(right) && wrong.every(never) && `${LETTERS[right[0]]}${LETTERS[right[1]]}` === value;
    },
    render({ atoms, main, lits, right, wrong }) {
      const fact = (i) => statementText(atoms, { form: 'fact', a: lits[i] });
      const says = (i, j) => `${LETTERS[i]}${LETTERS[j]} ("${unquote(fact(i))}, so ${lower(unquote(fact(j)))}")`;
      const wrongs = wrong.map(([i, j]) => {
        const row = counterexample([main, { form: 'fact', a: lits[i] }], { form: 'fact', a: lits[j] });
        return `${says(i, j)} fails: "${row ? rowText(atoms, row) : ''}" fits the main statement and the first sentence.`;
      });
      const rule =
        main.form === 'either'
          ? 'Either-or gives two moves: deny one side and the other follows.'
          : main.form === 'unless'
            ? '"Unless" means "if not", and the contrapositive is the other safe move.'
            : 'The rule gives its arrow and its contrapositive, nothing else.';
      return {
        question: `A main statement is followed by four statements A, B, C and D. In which ordered pair does the first statement, together with the main statement, make the second certain?\nMain statement: ${statementText(atoms, main)}\n${lits.map((l, i) => `${LETTERS[i]}. ${fact(i)}`).join('\n')}`,
        explanation: `${rule} ${says(right[0], right[1])} follows: when ${lower(unquote(fact(right[0])))}, the main statement can only hold if ${lower(unquote(fact(right[1])))}. ${wrongs.join(' ')}`,
        solutionSteps: [rule, `${LETTERS[right[0]]} → ${LETTERS[right[1]]}: ${unquote(fact(right[0]))}, so ${lower(fact(right[1]))}`, 'Each other pair has a situation that fits the main statement and the first sentence but not the second.'],
        method: 'Turn the main statement into its two safe arrows, then match letters.',
        hints: ['Rewrite the main statement as "if …, then …" (or two such arrows for either-or).', 'The two safe pairs are the arrow and its contrapositive. Which is offered?'],
        commonMistakes: ['Choosing the converse pair (second letter first).', 'For either-or, choosing "one side, so not the other": both may be true.']
      };
    }
  }
];
