/**
 * Critical reasoning: an argument mapped as premises → gap → conclusion. Pick
 * one of three short arguments, the question being asked (strengthen, weaken,
 * assumption) and one of five candidate statements; the meter shows how far the
 * statement moves the argument and the verdict says whether it answers the
 * question or which classic trap it is. The negation test turns the statement
 * round: only the necessary assumption, negated, breaks the argument.
 *
 * Each statement carries its role and its effect (−2 breaks the link … +2
 * closes the gap), worked out by hand from the gap the argument leaves open;
 * the roles are what the critical-reasoning lesson teaches, and
 * tests/critical-reasoning.test.js checks every argument has one of each.
 * Plot kind: argument (components/reasoningPlotsArgument.js).
 */

export const ROLES = {
  strengthen: 'Narrows the gap',
  weaken: 'Widens the gap',
  assumption: 'States the gap as fact (necessary assumption)',
  restate: 'Restates a premise',
  scope: 'Out of scope'
};

export const EFFECT_WORDS = { '-2': 'Breaks the argument', '-1': 'Weakens it', 0: 'No effect', 1: 'Helps a little', 2: 'Strengthens it' };

/** Each argument: premises, conclusion, the gap, and five statements A–E (one of each role). */
export const ARGUMENTS = {
  library: {
    title: 'Longer library hours',
    premises: ['The city library now stays open until 10 p.m. instead of 7 p.m.', 'Since the change, the number of books borrowed each month has risen by a quarter.'],
    conclusion: 'The longer opening hours caused the rise in borrowing.',
    gap: 'Nothing else that changed at the same time explains the rise.',
    statements: {
      a: { role: 'restate', text: 'Monthly borrowing is now about 25 percent higher than before the hours changed.', negated: 'Monthly borrowing is not higher than before.', effect: 0, negatedEffect: 0 },
      b: { role: 'strengthen', text: 'Most of the extra loans are issued between 7 p.m. and 10 p.m., in the newly added hours.', negated: 'Few of the extra loans are issued in the newly added hours.', effect: 2, negatedEffect: -1 },
      c: { role: 'scope', text: 'Libraries in some other countries charge a membership fee.', negated: 'No library anywhere charges a membership fee.', effect: 0, negatedEffect: 0 },
      d: { role: 'assumption', text: 'The library did not, at the same time, add a large new collection that would explain the rise on its own.', negated: 'At the same time the library added a large new collection that explains the rise on its own.', effect: 1, negatedEffect: -2 },
      e: { role: 'weaken', text: 'That same month, the city’s schools began requiring every pupil to borrow two library books a term.', negated: 'The schools made no new rule about borrowing library books.', effect: -2, negatedEffect: 1 }
    }
  },
  lanes: {
    title: 'Painted cycle lanes',
    premises: ['Ravipur painted cycle lanes on its main roads two years ago.', 'Since then, reported injuries to cyclists in the city have fallen by 30 percent.'],
    conclusion: 'Painted lanes make cycling safer.',
    gap: 'The fall in injuries reflects safer cycling, not fewer cyclists or another cause.',
    statements: {
      a: { role: 'weaken', text: 'After a fuel subsidy began two years ago, the number of people cycling in Ravipur fell by half.', negated: 'The number of people cycling in Ravipur has not fallen.', effect: -2, negatedEffect: 1 },
      b: { role: 'restate', text: 'Fewer cyclist injuries are reported in Ravipur now than two years ago.', negated: 'Cyclist injuries reported in Ravipur have not fallen.', effect: 0, negatedEffect: 0 },
      c: { role: 'assumption', text: 'The number of people cycling in Ravipur did not fall sharply over the two years.', negated: 'The number of people cycling in Ravipur fell sharply over the two years.', effect: 1, negatedEffect: -2 },
      d: { role: 'scope', text: 'Painted lanes cost far less to build than lanes separated by a kerb.', negated: 'Painted lanes cost as much as kerbed lanes.', effect: 0, negatedEffect: 0 },
      e: { role: 'strengthen', text: 'Injuries fell most on the roads that got lanes and hardly at all on roads that did not.', negated: 'Injuries fell just as much on roads without lanes.', effect: 2, negatedEffect: -1 }
    }
  },
  online: {
    title: 'Advertising online',
    premises: ['A snack company moved its advertising from television to short online videos.', 'Its sales to customers under 25 rose sharply the next quarter.'],
    conclusion: 'The company should move all its advertising online.',
    gap: 'Older customers will respond to online videos as well as younger ones did.',
    statements: {
      a: { role: 'scope', text: 'Several of the online videos were filmed inside the company’s own factory.', negated: 'None of the videos were filmed in the factory.', effect: 0, negatedEffect: 0 },
      b: { role: 'assumption', text: 'Customers aged 25 and over will not buy much less when the television advertisements stop.', negated: 'Customers aged 25 and over will buy much less when the television advertisements stop.', effect: 1, negatedEffect: -2 },
      c: { role: 'weaken', text: 'Most of the company’s sales come from customers over 40, who learn about new snacks mainly from television.', negated: 'Few of the company’s sales come from customers who rely on television.', effect: -2, negatedEffect: 1 },
      d: { role: 'strengthen', text: 'A survey finds that the company’s older customers now watch more online video than television.', negated: 'The company’s older customers watch far more television than online video.', effect: 2, negatedEffect: -1 },
      e: { role: 'restate', text: 'Sales to customers under 25 went up after the switch to online videos.', negated: 'Sales to customers under 25 did not go up.', effect: 0, negatedEffect: 0 }
    }
  }
};

const QUESTIONS = {
  strengthen: 'Which statement most strengthens the argument?',
  weaken: 'Which statement most weakens the argument?',
  assumption: 'Which statement is an assumption the argument needs?'
};

/** The right role for each question, and what each other role is, as a trap. */
const VERDICTS = {
  strengthen: { strengthen: 'best', assumption: 'partial', weaken: 'opposite', restate: 'restate', scope: 'scope' },
  weaken: { weaken: 'best', strengthen: 'opposite', assumption: 'opposite', restate: 'restate', scope: 'scope' },
  assumption: { assumption: 'best', strengthen: 'partial', weaken: 'opposite', restate: 'restate', scope: 'scope' }
};

const VERDICT_TEXT = {
  best: 'The answer: it works on the gap, in the direction the question asks.',
  partial: 'Helps, but not the best answer here.',
  opposite: 'Trap: opposite direction.',
  restate: 'Trap: restates a premise. It adds nothing new.',
  scope: 'Trap: out of scope. It never touches the gap.'
};

const LETTERS = ['a', 'b', 'c', 'd', 'e'];

export const argumentGap = {
  id: 'argument-gap',
  topicId: 'critical-reasoning',
  title: 'Mind the gap: what moves an argument',
  summary: 'Map a short argument as premises, gap and conclusion, then try five statements against it. Watch how far each one moves the argument, whether it answers the question asked or falls into a classic trap, and use the negation test: only the assumption the argument needs, turned false, breaks it.',
  controls: [
    {
      id: 'argument',
      label: 'Argument',
      type: 'choice',
      options: Object.entries(ARGUMENTS).map(([id, a]) => ({ id, label: a.title })),
      default: 'library'
    },
    {
      id: 'question',
      label: 'The question asks you to',
      type: 'choice',
      options: [
        { id: 'strengthen', label: 'Strengthen' },
        { id: 'weaken', label: 'Weaken' },
        { id: 'assumption', label: 'Find the assumption' }
      ],
      default: 'strengthen'
    },
    {
      id: 'statement',
      label: 'Statement',
      type: 'choice',
      options: LETTERS.map((id) => ({ id, label: id.toUpperCase() })),
      default: 'a'
    },
    {
      id: 'negate',
      label: 'Negation test',
      type: 'choice',
      options: [
        { id: 'off', label: 'Statement as written' },
        { id: 'on', label: 'Statement negated' }
      ],
      default: 'off'
    }
  ],
  compute(values) {
    const arg = ARGUMENTS[values.argument];
    const s = arg.statements[values.statement];
    const negate = values.negate === 'on';
    const effect = negate ? s.negatedEffect : s.effect;
    const verdict = VERDICTS[values.question][s.role];
    const collapses = negate && effect === -2;
    const letter = values.statement.toUpperCase();
    const shown = negate ? s.negated : s.text;
    const verdictText = negate
      ? collapses
        ? 'Negated, it breaks the argument: so the argument needs it. That is the negation test for an assumption.'
        : s.role === 'restate'
          ? 'Negated, it only denies a premise; that says nothing about the gap.'
          : 'Negated, the argument survives, so the argument does not need it.'
      : VERDICT_TEXT[verdict];
    return {
      numbers: { argument: values.argument, question: values.question, role: s.role, effect, verdict, negate, collapses },
      readouts: [
        { label: 'Question', value: QUESTIONS[values.question] },
        { label: `Statement ${letter}${negate ? ' (negated)' : ''}`, value: shown },
        { label: 'What it does', value: ROLES[s.role] },
        { label: 'Effect on the argument', value: EFFECT_WORDS[effect] },
        { label: 'Verdict', value: verdictText }
      ],
      plot: {
        kind: 'argument',
        title: arg.title,
        premises: arg.premises,
        conclusion: arg.conclusion,
        gap: arg.gap,
        statement: { letter, text: shown, negated: negate },
        effect,
        effectText: EFFECT_WORDS[effect],
        verdict: negate ? (collapses ? 'best' : 'none') : verdict,
        verdictText,
        summary: `${arg.title}. Premises: ${arg.premises.join(' ')} Conclusion: ${arg.conclusion} Gap: ${arg.gap} Statement ${letter}${negate ? ', negated' : ''}: ${shown} Effect: ${EFFECT_WORDS[effect]}. ${verdictText}`
      },
      insight: negate
        ? collapses
          ? 'Turned false, this statement cuts the link between premise and conclusion: the argument cannot do without it.'
          : 'Turned false, this statement leaves the argument standing, so it is not something the argument needs.'
        : verdict === 'best'
          ? `Right for this question: it acts on the gap (${arg.gap.charAt(0).toLowerCase()}${arg.gap.slice(1, -1)}).`
          : verdict === 'opposite'
            ? 'This statement does touch the gap, but it pushes the argument the wrong way for the question asked.'
            : verdict === 'partial'
              ? 'This helps the argument, but another statement does the job asked for better.'
              : 'On topic, perhaps, but the gap is untouched: the argument is exactly as strong as before.'
    };
  },
  tasks: [
    {
      id: 'close-gap',
      prompt: 'With the strengthen question, find the statement that strengthens the library argument the most.',
      check: (values, n) => n.argument === 'library' && n.question === 'strengthen' && n.role === 'strengthen' && !n.negate,
      solution: { argument: 'library', question: 'strengthen', statement: 'b', negate: 'off' }
    },
    {
      id: 'other-cause',
      prompt: 'Switch to the cycle-lanes argument and the weaken question. Find the statement that offers another explanation for the fall in injuries.',
      check: (values, n) => n.argument === 'lanes' && n.question === 'weaken' && n.role === 'weaken' && !n.negate,
      solution: { argument: 'lanes', question: 'weaken', statement: 'a', negate: 'off' }
    },
    {
      id: 'negation',
      prompt: 'Ask for the assumption, turn on the negation test, and find the statement whose negation breaks the argument.',
      check: (values, n) => n.question === 'assumption' && n.negate && n.collapses,
      solution: { argument: 'library', question: 'assumption', statement: 'd', negate: 'on' }
    },
    {
      id: 'opposite',
      prompt: 'On the advertising argument, with the weaken question, find the opposite-direction trap: a statement that would be the answer if you had been asked to strengthen.',
      check: (values, n) => n.argument === 'online' && n.question === 'weaken' && n.role === 'strengthen' && !n.negate,
      solution: { argument: 'online', question: 'weaken', statement: 'd', negate: 'off' }
    }
  ]
};

export const argumentSims = [argumentGap];
