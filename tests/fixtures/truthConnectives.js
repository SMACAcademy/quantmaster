/**
 * The hand-written truth-and-connectives questions in structured form (see
 * tests/truth-and-connectives.test.js). Two kinds:
 *
 *   puzzle      a truth-teller puzzle (utils/reasoning/truthLogic.js). Every
 *               statement and rule must be printed word for word, exactly one
 *               world may be consistent, and `ask` says what is asked:
 *                 truthTellers / liars   who is of that type ("Asha only")
 *                 culprit                who did the deed
 *                 liarOne                the one person lying
 *                 alt                    who the alternator is
 *                 countLiars             how many liars ("3")
 *                 trueClaim              which of `candidates` is true
 *                 unsayable              which of `candidates` (said by
 *                                        person 0) nobody could say
 *
 *   connective  statements over `atoms`, printed from their templates;
 *               `premises` must appear word for word, and `mode` says what is
 *               asked:
 *                 follows   which of `candidates` must be true
 *                 same      which of `candidates` says the same as premise 0
 *                 pair      statements A–D are `letters` (literals); which
 *                           single ordered pair follows
 *                 pairSet   which option lists exactly the pairs that follow
 *               Every option must be decided the same way under every reading
 *               ("either … or" is read both as at least one and as exactly one).
 */

const S = (speaker, ...claims) => ({ speaker, claims });
const l = (atom, neg = false) => ({ atom, neg });

/* ------------------------------ atoms ------------------------------ */

const RAIN = {
  R: { yes: 'it rains', no: 'it does not rain' },
  C: { yes: 'the match is cancelled', no: 'the match is not cancelled' }
};
const SCHOLAR = {
  G: { yes: 'Meena gets the scholarship', no: 'Meena does not get the scholarship' },
  S: { yes: 'Meena scores above 90', no: 'Meena does not score above 90' }
};
const SHOP = {
  O: { yes: 'the shop opens', no: 'the shop does not open' },
  H: { yes: 'it is a holiday', no: 'it is not a holiday' }
};
const CLUB = {
  M: { yes: 'Ravi is a member of the club', no: 'Ravi is not a member of the club', group: 'members of the club', maybe: 'Ravi may or may not be a member of the club' },
  G: { yes: 'Ravi is a graduate', no: 'Ravi is not a graduate', group: 'graduates', maybe: 'Ravi may or may not be a graduate' },
  K: { yes: 'Ravi is a smoker', no: 'Ravi is not a smoker', group: 'smokers', maybe: 'Ravi may or may not be a smoker' }
};
const ALARM = {
  A: { yes: 'the alarm rings', no: 'the alarm does not ring' },
  W: { yes: 'the guard wakes up', no: 'the guard does not wake up' }
};
const CROPS = {
  F: { yes: 'the crops fail', no: 'the crops do not fail' },
  J: { yes: 'it rains in July', no: 'it does not rain in July' }
};
const PUMP = {
  P: { yes: 'the pump is faulty', no: 'the pump is not faulty' },
  Q: { yes: 'the pipe is blocked', no: 'the pipe is not blocked' }
};
const TEST = {
  A: { yes: 'Arun passed the test', no: 'Arun did not pass the test', subject: 'Arun', verb: 'passed the test' },
  B: { yes: 'Bina passed the test', no: 'Bina did not pass the test', subject: 'Bina', verb: 'passed the test' }
};
const BRIDGE = {
  B: { yes: 'the budget is approved', no: 'the budget is not approved', maybe: 'the budget may or may not be approved' },
  G: { yes: 'the bridge is built', no: 'the bridge is not built' },
  P: { yes: 'the contractor is paid', no: 'the contractor is not paid' }
};
const PARTY = {
  R: { yes: 'Ravi goes to the party', no: 'Ravi does not go to the party' },
  S: { yes: 'Sita goes to the party', no: 'Sita does not go to the party' },
  E: { yes: 'the exam season is over', no: 'the exam season is not over' }
};

/* ------------------------------ puzzles ------------------------------ */

const TL = ['truth', 'liar'];

const ASHA = { people: ['Asha', 'Bala'], types: TL, statements: [S(0, { t: 'is', who: 1, type: 'liar' }), S(1, { t: 'and', parts: [{ t: 'is', who: 0, type: 'truth' }, { t: 'is', who: 1, type: 'truth' }] })] };

const ISLAND = { people: ['Kumar', 'Lalitha'], types: TL, statements: [] };

const LADDU = {
  people: ['Farhan', 'Gita', 'Hari'],
  types: TL,
  deed: { did: 'ate the last laddu', didNot: 'did not eat the last laddu' },
  rules: [{ t: 'count', type: 'liar', op: 'eq', k: 1 }],
  statements: [S(0, { t: 'oneOf', a: 1, b: 2 }), S(1, { t: 'didNot', who: 0 }), S(2, { t: 'didNot', who: 2 })]
};

const UMA = {
  people: ['Uma', 'Varun', 'Wasim'],
  types: TL,
  statements: [S(0, { t: 'same', a: 0, b: 2 }), S(1, { t: 'same', a: 0, b: 2 }), S(2, { t: 'count', type: 'liar', op: 'eq', k: 2 })]
};

const KEYS = {
  people: ['Kiran', 'Lata', 'Mohan', 'Neha'],
  types: TL,
  deed: { did: 'took the keys', didNot: 'did not take the keys' },
  rules: [{ t: 'count', type: 'liar', op: 'eq', k: 1 }],
  statements: [S(0, { t: 'didNot', who: 3 }), S(1, { t: 'did', who: 0 }), S(2, { t: 'oneOf', a: 0, b: 3 }), S(3, { t: 'did', who: 1 })]
};

const ALT3 = {
  people: ['Deepa', 'Elango', 'Fathima'],
  types: ['truth', 'liar', 'alt'],
  rules: [
    { t: 'count', type: 'truth', op: 'eq', k: 1 },
    { t: 'count', type: 'liar', op: 'eq', k: 1 },
    { t: 'count', type: 'alt', op: 'eq', k: 1 }
  ],
  statements: [
    S(0, { t: 'is', who: 2, type: 'liar' }, { t: 'is', who: 1, type: 'liar' }),
    S(1, { t: 'is', who: 0, type: 'alt' }, { t: 'diff', a: 1, b: 0 }),
    S(2, { t: 'same', a: 2, b: 1 }, { t: 'is', who: 0, type: 'truth' })
  ]
};

export const FILE_SET = {
  people: ['Pallavi', 'Qasim', 'Reema', 'Sunil'],
  types: ['truth', 'liar', 'alt'],
  deed: { did: 'deleted the file', didNot: 'did not delete the file' },
  rules: [
    { t: 'count', type: 'alt', op: 'eq', k: 1 },
    { t: 'count', type: 'truth', op: 'eq', k: 1 }
  ],
  statements: [
    S(0, { t: 'is', who: 1, type: 'liar' }, { t: 'isNot', who: 3, type: 'truth' }),
    S(1, { t: 'isNot', who: 0, type: 'liar' }, { t: 'didNot', who: 3 }),
    S(2, { t: 'is', who: 1, type: 'alt' }, { t: 'did', who: 0 }),
    S(3, { t: 'is', who: 2, type: 'truth' }, { t: 'didNot', who: 1 })
  ]
};

const FOUR = {
  people: ['Tara', 'Imran', 'Jaya', 'Yusuf'],
  types: TL,
  statements: [
    S(0, { t: 'count', type: 'liar', op: 'eq', k: 1 }),
    S(1, { t: 'same', a: 0, b: 2 }),
    S(2, { t: 'is', who: 3, type: 'liar' }),
    S(3, { t: 'diff', a: 3, b: 1 })
  ]
};

/* ------------------------------ the questions ------------------------------ */

const q = (n) => `truth-and-connectives-q-${String(n).padStart(3, '0')}`;

export const questions = [
  // Easy
  {
    id: q(1),
    kind: 'connective',
    atoms: RAIN,
    premises: [{ form: 'if', a: l('R'), b: l('C') }],
    mode: 'follows',
    candidates: [
      { form: 'if', a: l('C', true), b: l('R', true) },
      { form: 'if', a: l('C'), b: l('R') },
      { form: 'if', a: l('R', true), b: l('C', true) },
      { form: 'either', a: l('R'), b: l('C') }
    ]
  },
  {
    id: q(2),
    kind: 'connective',
    atoms: SCHOLAR,
    premises: [{ form: 'onlyIf', a: l('G'), b: l('S') }],
    mode: 'same',
    candidates: [
      { form: 'if', a: l('G'), b: l('S') },
      { form: 'if', a: l('S'), b: l('G') },
      { form: 'if', a: l('G', true), b: l('S', true) },
      { form: 'if', a: l('S', true), b: l('G') }
    ]
  },
  {
    id: q(3),
    kind: 'connective',
    atoms: SHOP,
    premises: [{ form: 'unless', a: l('O'), b: l('H') }],
    mode: 'same',
    candidates: [
      { form: 'if', a: l('H', true), b: l('O') },
      { form: 'if', a: l('H'), b: l('O', true) },
      { form: 'if', a: l('O'), b: l('H', true) },
      { form: 'if', a: l('O', true), b: l('H', true) }
    ]
  },
  { id: q(4), kind: 'puzzle', puzzle: ASHA, ask: 'truthTellers' },
  {
    id: q(5),
    kind: 'puzzle',
    puzzle: ISLAND,
    ask: 'unsayable',
    candidates: [{ t: 'is', who: 0, type: 'liar' }, { t: 'is', who: 0, type: 'truth' }, { t: 'is', who: 1, type: 'liar' }, { t: 'same', a: 0, b: 1 }]
  },
  { id: q(6), kind: 'puzzle', puzzle: LADDU, ask: 'culprit' },
  {
    id: q(7),
    kind: 'connective',
    atoms: CLUB,
    premises: [{ form: 'all', a: l('M'), b: l('G') }, { form: 'no', a: l('G'), b: l('K') }, { form: 'fact', a: l('M') }],
    mode: 'follows',
    candidates: [{ form: 'fact', a: l('K', true) }, { form: 'fact', a: l('K') }, { form: 'open', a: l('K') }, { form: 'fact', a: l('G', true) }]
  },
  // Medium
  {
    id: q(8),
    kind: 'connective',
    atoms: ALARM,
    premises: [{ form: 'if', a: l('A'), b: l('W') }],
    mode: 'pairSet',
    letters: { A: l('A'), B: l('W'), C: l('A', true), D: l('W', true) }
  },
  {
    id: q(9),
    kind: 'connective',
    atoms: CROPS,
    premises: [{ form: 'unless', a: l('F'), b: l('J') }],
    mode: 'pairSet',
    letters: { A: l('J'), B: l('F'), C: l('J', true), D: l('F', true) }
  },
  {
    id: q(10),
    kind: 'connective',
    atoms: PUMP,
    premises: [{ form: 'either', a: l('P'), b: l('Q') }],
    mode: 'pair',
    letters: { A: l('P'), B: l('Q'), C: l('P', true), D: l('Q', true) }
  },
  {
    id: q(11),
    kind: 'connective',
    atoms: TEST,
    premises: [{ form: 'neither', a: l('A'), b: l('B') }],
    mode: 'same',
    candidates: [
      { form: 'both', a: l('A', true), b: l('B', true) },
      { form: 'if', a: l('A'), b: l('B', true) },
      { form: 'onlyIf', a: l('A'), b: l('B') },
      { form: 'either', a: l('A', true), b: l('B', true) }
    ]
  },
  { id: q(12), kind: 'puzzle', puzzle: UMA, ask: 'truthTellers' },
  { id: q(13), kind: 'puzzle', puzzle: KEYS, ask: 'culprit' },
  { id: q(14), kind: 'puzzle', puzzle: ALT3, ask: 'alt' },
  // Complex: a CAT-style set of four on one puzzle, then three more
  { id: q(15), kind: 'puzzle', puzzle: FILE_SET, ask: 'alt' },
  { id: q(16), kind: 'puzzle', puzzle: FILE_SET, ask: 'culprit' },
  { id: q(17), kind: 'puzzle', puzzle: FILE_SET, ask: 'liars' },
  {
    id: q(18),
    kind: 'puzzle',
    puzzle: FILE_SET,
    ask: 'trueClaim',
    candidates: [{ t: 'isNot', who: 3, type: 'truth' }, { t: 'did', who: 0 }, { t: 'is', who: 2, type: 'truth' }, { t: 'is', who: 1, type: 'alt' }]
  },
  {
    id: q(19),
    kind: 'connective',
    atoms: BRIDGE,
    premises: [{ form: 'if', a: l('B'), b: l('G') }, { form: 'onlyIf', a: l('G'), b: l('P') }, { form: 'fact', a: l('P', true) }],
    mode: 'follows',
    candidates: [{ form: 'fact', a: l('B', true) }, { form: 'both', a: l('B'), b: l('G', true) }, { form: 'fact', a: l('G') }, { form: 'open', a: l('B') }]
  },
  {
    id: q(20),
    kind: 'connective',
    atoms: PARTY,
    premises: [{ form: 'unless', a: l('R', true), b: l('S') }, { form: 'onlyIf', a: l('S'), b: l('E') }],
    mode: 'follows',
    candidates: [
      { form: 'if', a: l('R'), b: l('E') },
      { form: 'if', a: l('E'), b: l('R') },
      { form: 'if', a: l('R', true), b: l('S', true) },
      { form: 'if', a: l('S'), b: l('R') }
    ]
  },
  { id: q(21), kind: 'puzzle', puzzle: FOUR, ask: 'countLiars' }
];
