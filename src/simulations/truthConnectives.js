/**
 * Truth-tellers, liars and connectives: a world explorer.
 *
 *   liars    three people, each set to truth-teller or liar. Every statement is
 *            marked true or false in that world, and turns red when its speaker
 *            could not have said it. Optionally, every one of the 8 worlds is
 *            listed with the statement that rules it out, until one is left.
 *   culprit  four suspects, one statement each, exactly one lying: choose the
 *            culprit and count the false statements.
 *   ifthen   choose whether P and Q are true; "if P, then Q" sits beside its
 *            converse, inverse and contrapositive in a four-row truth table.
 *
 * All the logic is utils/reasoning/truthLogic.js.
 * Plot kind: truth (components/reasoningPlotsTruth.js).
 */

import { allWorlds, checkWorld, claimText, consistentWorlds, evaluate, relatives, readings, statementText, whyNot } from '../utils/reasoning/truthLogic.js';

const S = (speaker, ...claims) => ({ speaker, claims });

const THREE = {
  people: ['Anil', 'Bhavna', 'Chetan'],
  types: ['truth', 'liar'],
  statements: [
    S(0, { t: 'is', who: 1, type: 'liar' }),
    S(1, { t: 'is', who: 2, type: 'liar' }),
    S(2, { t: 'and', parts: [{ t: 'is', who: 0, type: 'liar' }, { t: 'is', who: 1, type: 'liar' }] })
  ]
};
const KEYS3 = ['anil', 'bhavna', 'chetan'];

const PEN = {
  people: ['Joel', 'Kavin', 'Latha', 'Mani'],
  types: ['truth', 'liar'],
  deed: { did: 'took the pen', didNot: 'did not take the pen' },
  rules: [{ t: 'count', type: 'liar', op: 'eq', k: 1 }],
  statements: [S(0, { t: 'did', who: 1 }), S(1, { t: 'did', who: 2 }), S(2, { t: 'didNot', who: 0 }), S(3, { t: 'did', who: 2 })]
};
const PEN_KEYS = PEN.people.map((n) => n.toLowerCase());

const ATOMS = { P: { yes: 'it rains', no: 'it does not rain' }, Q: { yes: 'the match is cancelled', no: 'the match is not cancelled' } };
const REL = relatives({ atom: 'P', neg: false }, { atom: 'Q', neg: false });
const REL_ORDER = [
  ['statement', 'If P, Q', 'if P, Q'],
  ['converse', 'Converse', 'if Q, P'],
  ['inverse', 'Inverse', 'if not P, not Q'],
  ['contrapositive', 'Contrapositive', 'if not Q, not P']
];
const truthOf = (s, row) => evaluate(readings(s)[0], row);

const tf = (v) => (v ? 'true' : 'false');
const typeShort = { truth: 'truth-teller', liar: 'liar' };

function statementRows(puzzle, world) {
  const check = checkWorld(puzzle, world);
  return puzzle.statements.map((s, k) => {
    const value = check.statements[k].values[0];
    const type = puzzle.deed ? (value ? 'truth' : 'liar') : world.types[s.speaker];
    return {
      speaker: puzzle.people[s.speaker],
      text: `"${s.claims.map((c) => `${claimText(puzzle, c, s.speaker)}.`).join(' ')}"`,
      value,
      ok: check.statements[k].ok,
      note: puzzle.deed ? '' : check.statements[k].ok ? `${tf(value)}, as a ${typeShort[type]} would say` : `${tf(value)}, but a ${typeShort[type]} cannot say that`
    };
  });
}

function liarsPart(values) {
  const world = { types: KEYS3.map((k) => values[k]), culprit: null };
  const rows = statementRows(THREE, world);
  const bad = rows.filter((r) => !r.ok).length;
  const consistent = bad === 0;
  const worlds = allWorlds(THREE).map((w) => ({
    label: w.types.map((t, i) => `${THREE.people[i]} ${t === 'truth' ? 'T' : 'L'}`).join(' · '),
    ok: checkWorld(THREE, w).ok,
    current: w.types.join() === world.types.join(),
    why: whyNot(THREE, w) || 'every statement fits'
  }));
  const left = consistentWorlds(THREE).length;
  return {
    numbers: { mode: 'liars', consistent, contradictions: bad, worldsLeft: left, types: world.types },
    readouts: [
      { label: 'World', value: THREE.people.map((n, i) => `${n} ${typeShort[world.types[i]]}`).join(', ') },
      { label: 'Statements that fit', value: `${rows.length - bad} of ${rows.length}` },
      { label: 'Consistent?', value: consistent ? 'Yes: nobody contradicts their type' : 'No: a red statement could not have been said' },
      { label: 'Worlds that fit', value: `${left} of ${worlds.length}` }
    ],
    plot: {
      kind: 'truth',
      mode: 'liars',
      people: THREE.people.map((name, i) => ({ name, tag: typeShort[world.types[i]], mark: world.types[i] })),
      statements: rows.map((r) => ({ ...r, state: r.ok ? 'ok' : 'conflict', badge: r.ok ? 'fits' : 'contradiction' })),
      worlds: values.worlds === 'show' ? worlds : null,
      message: consistent ? 'Every statement fits its speaker: this world is consistent.' : `${bad} statement${bad === 1 ? '' : 's'} in red: this world is impossible.`,
      summary: `${THREE.people.map((n, i) => `${n}: ${typeShort[world.types[i]]}`).join('; ')}. ${rows.map((r) => `${r.speaker} says ${r.text} (${r.note})`).join('. ')}.`
    },
    insight: consistent
      ? 'This is the one world in which every speaker fits: Bhavna tells the truth, Anil and Chetan lie. Check that each of the other seven breaks somewhere.'
      : `Start from one person: if ${THREE.people[2]} told the truth, ${THREE.people[0]} and ${THREE.people[1]} would both be liars, but then ${THREE.people[0]}'s "Bhavna is a liar" would be true. Follow what each choice forces.`
  };
}

function culpritPart(values) {
  const c = PEN_KEYS.indexOf(values.culprit);
  // With one statement each, a speaker lies exactly when that statement is false.
  const base = checkWorld(PEN, { types: PEN.people.map(() => 'truth'), culprit: c });
  const world = { types: base.statements.map((s) => (s.values[0] ? 'truth' : 'liar')), culprit: c };
  const rows = statementRows(PEN, world);
  const lies = rows.filter((r) => !r.value).length;
  const consistent = lies === 1;
  const counts = PEN.people.map((name, j) => {
    const w = { types: ['truth', 'truth', 'truth', 'truth'], culprit: j };
    const n = checkWorld(PEN, w).statements.filter((s) => !s.values[0]).length;
    return { label: `${name} took it`, ok: n === 1, current: j === c, why: `${n} false statement${n === 1 ? '' : 's'}` };
  });
  return {
    numbers: { mode: 'culprit', consistent, lies, culprit: c },
    readouts: [
      { label: 'Culprit tried', value: PEN.people[c] },
      { label: 'False statements', value: `${lies} (the puzzle says exactly 1)` },
      { label: 'Consistent?', value: consistent ? 'Yes' : 'No' }
    ],
    plot: {
      kind: 'truth',
      mode: 'culprit',
      people: PEN.people.map((name, j) => ({ name, tag: j === c ? 'culprit?' : '', mark: j === c ? 'culprit' : null })),
      statements: rows.map((r) => ({ ...r, state: r.value ? 'ok' : consistent ? 'lie' : 'conflict', badge: r.value ? 'true' : consistent ? 'false: the one lie' : 'false' })),
      worlds: values.worlds === 'show' ? counts : null,
      message: consistent ? `Exactly one statement is false: ${PEN.people[c]} took the pen.` : `${lies} false statement${lies === 1 ? '' : 's'}, but exactly one person is lying.`,
      summary: `Suppose ${PEN.people[c]} took the pen. ${rows.map((r) => `${r.speaker} says ${r.text}: ${tf(r.value)}`).join('. ')}. ${lies} false.`
    },
    insight: consistent
      ? 'One lie, as the puzzle says, and every other choice of culprit gives a different count. Notice that Kavin and Mani say the same thing, so they are both right or both wrong: with one liar, both are right.'
      : 'Count the red statements. Two people who say the same thing stand or fall together, so with only one liar they must both be telling the truth.'
  };
}

function ifThenPart(values) {
  const p = values.p === 'true';
  const q = values.q === 'true';
  const row = { P: p, Q: q };
  const now = Object.fromEntries(REL_ORDER.map(([k]) => [k, truthOf(REL[k], row)]));
  const rows = [
    [true, true],
    [true, false],
    [false, true],
    [false, false]
  ].map(([a, b]) => ({ p: a, q: b, values: REL_ORDER.map(([k]) => truthOf(REL[k], { P: a, Q: b })), current: a === p && b === q }));
  const said = (k) => statementText(ATOMS, REL[k]);
  return {
    numbers: { mode: 'ifthen', p, q, ...now },
    readouts: [
      { label: 'P', value: `${tf(p)}: ${ATOMS.P[p ? 'yes' : 'no']}` },
      { label: 'Q', value: `${tf(q)}: ${ATOMS.Q[q ? 'yes' : 'no']}` },
      ...REL_ORDER.map(([k, label, form]) => ({ label: k === 'statement' ? label : `${label} (${form})`, value: tf(now[k]) }))
    ],
    plot: {
      kind: 'truth',
      mode: 'ifthen',
      headers: ['P', 'Q', ...REL_ORDER.map(([, label]) => label)],
      sentences: REL_ORDER.map(([k, label, form]) => (k === 'statement' ? `${label}: ${said(k)}` : `${label} (${form}): ${said(k)}`)),
      rows,
      message: `P: ${ATOMS.P.yes}. Q: ${ATOMS.Q.yes}.`,
      summary: `P ${tf(p)}, Q ${tf(q)}. ${REL_ORDER.map(([k, label]) => `${label}: ${tf(now[k])}`).join('. ')}.`
    },
    insight: p && !q
      ? 'This is the only row that breaks "if P, Q", and it breaks the contrapositive too: the two always agree. The converse and inverse survive it.'
      : !p && q
        ? '"If P, Q" holds here (no rain, match cancelled anyway), but the converse and inverse fail: that is why they say something different.'
        : 'In this row all four agree. The difference shows only when P and Q disagree: try P true, Q false and then P false, Q true.'
  };
}

export const truthExplorer = {
  id: 'truth-explorer',
  topicId: 'truth-and-connectives',
  title: 'Who is lying? A world explorer',
  summary: 'Set each speaker to truth-teller or liar, or choose a culprit, and watch every statement that its speaker could not have made turn red, until one consistent world is left. Then switch to "if P, then Q" and see which rows make it, its converse, inverse and contrapositive true.',
  controls: [
    {
      id: 'mode',
      label: 'Puzzle',
      type: 'choice',
      options: [
        { id: 'liars', label: 'Three speakers' },
        { id: 'culprit', label: 'Who took the pen?' },
        { id: 'ifthen', label: 'If P, then Q' }
      ],
      default: 'liars'
    },
    ...THREE.people.map((name, i) => ({
      id: KEYS3[i],
      label: name,
      type: 'choice',
      options: [
        { id: 'truth', label: 'Truth-teller' },
        { id: 'liar', label: 'Liar' }
      ],
      default: 'truth',
      showWhen: { mode: 'liars' }
    })),
    { id: 'culprit', label: 'Culprit', type: 'choice', options: PEN.people.map((name, j) => ({ id: PEN_KEYS[j], label: name })), default: 'joel', showWhen: { mode: 'culprit' } },
    { id: 'p', label: `P: ${ATOMS.P.yes}`, type: 'choice', options: [{ id: 'true', label: 'True' }, { id: 'false', label: 'False' }], default: 'true', showWhen: { mode: 'ifthen' } },
    { id: 'q', label: `Q: ${ATOMS.Q.yes}`, type: 'choice', options: [{ id: 'true', label: 'True' }, { id: 'false', label: 'False' }], default: 'true', showWhen: { mode: 'ifthen' } },
    { id: 'worlds', label: 'Every world', type: 'choice', options: [{ id: 'hide', label: 'Hidden' }, { id: 'show', label: 'Shown' }], default: 'hide', showWhen: { mode: ['liars', 'culprit'] } }
  ],
  compute(values) {
    if (values.mode === 'culprit') return culpritPart(values);
    if (values.mode === 'ifthen') return ifThenPart(values);
    return liarsPart(values);
  },
  tasks: [
    {
      id: 'one-world',
      prompt: 'Three speakers: find the one world with no red statement. Who is the truth-teller?',
      check: (values, n) => n.mode === 'liars' && n.consistent,
      solution: { mode: 'liars', anil: 'liar', bhavna: 'truth', chetan: 'liar' }
    },
    {
      id: 'pen',
      prompt: 'Who took the pen? Find the culprit that leaves exactly one false statement.',
      check: (values, n) => n.mode === 'culprit' && n.consistent,
      solution: { mode: 'culprit', culprit: 'latha' }
    },
    {
      id: 'converse-fails',
      prompt: 'If P, then Q: find the row where the statement is true but its converse is false.',
      check: (values, n) => n.mode === 'ifthen' && n.statement && !n.converse,
      solution: { mode: 'ifthen', p: 'false', q: 'true' }
    }
  ]
};

export const truthSims = [truthExplorer];
