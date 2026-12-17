/**
 * Eligibility tests: tick each condition for a candidate (met, not met or not
 * given) and each exception, and see which of the five courses of action
 * follows, with the reason.
 *
 * The block is a Probationary Officer notice with five conditions and two
 * exceptions. The decision is decideFromStatuses (utils/reasoning/eligibility.js),
 * the same rule the questions use.
 * Plot kind: eligibility (components/reasoningPlotsEligibility.js).
 */

import { LETTERS, OUTCOMES, ROMAN, decideFromStatuses, outcomeTexts } from '../utils/reasoning/eligibility.js';

const POLICY = {
  asOn: '2024-10-01',
  authorities: ['General Manager', 'Executive Director'],
  conditions: [
    { id: 'grad', short: 'Graduate with at least 60% marks' },
    { id: 'age', short: '21 to 30 years old on 1 October 2024' },
    { id: 'bexp', short: 'At least 2 years of experience in a bank' },
    { id: 'test', short: 'At least 45% in the written test' },
    { id: 'iv', short: 'At least 40% in the interview' }
  ],
  exceptions: [
    { replaces: 'grad', refer: 0, short: 'Postgraduate degree with at least 65% marks' },
    { replaces: 'test', refer: 1, short: 'At least 40% in the written test and 60% in the interview' }
  ]
};

const STATE = { met: true, not: false, unknown: null };
const CHOICES = [
  { id: 'met', label: 'Met' },
  { id: 'not', label: 'Not met' },
  { id: 'unknown', label: 'Not given' }
];
const TEXTS = outcomeTexts(POLICY.authorities);
const SHORT = ['Selected', 'Not selected', `Refer to ${POLICY.authorities[0]}`, `Refer to ${POLICY.authorities[1]}`, 'Data inadequate'];
const romanOf = (id) => ROMAN[POLICY.conditions.findIndex((c) => c.id === id)];
const list = (ids) => ids.map((id) => `(${romanOf(id)})`).join(' and ');

function reasonText(d) {
  const ex = d.exception ? POLICY.exceptions.findIndex((e) => e.replaces === d.exception.replaces) : -1;
  switch (d.reason) {
    case 'all-met':
      return 'Every condition is met: selected. The exceptions are never looked at.';
    case 'two-failed':
      return `Conditions ${list(d.failed)} ${d.failed.length === 2 ? 'both' : 'all'} fail. An exception needs every other condition met, so no exception can help: not selected.`;
    case 'failed-no-exception':
      return `Condition ${list(d.failed)} fails and no exception replaces it: not selected${d.unknown.length ? ', whatever the missing facts say' : ''}.`;
    case 'exception-failed':
      return `Condition ${list(d.failed)} fails and exception (${LETTERS[ex]}) is not met either: not selected.`;
    case 'exception-unknown':
      return `Condition ${list(d.failed)} fails, and exception (${LETTERS[ex]}) cannot be checked: data inadequate.`;
    case 'other-unknown':
      return `Exception (${LETTERS[ex]}) would cover ${list(d.failed)}, but condition ${list(d.unknown)} is not given: data inadequate.`;
    case 'exception-met':
      return `Only condition ${list(d.failed)} fails and exception (${LETTERS[ex]}) is met: refer to the ${POLICY.authorities[POLICY.exceptions[ex].refer]}.`;
    default:
      return `No condition fails, but condition ${list(d.unknown)} is not given: data inadequate.`;
  }
}

export const eligibilityChecker = {
  id: 'eligibility-checker',
  topicId: 'eligibility-tests',
  title: 'Tick the conditions, see the decision',
  summary: 'A Probationary Officer notice with five conditions and two exceptions. Mark each condition met, not met or not given for a candidate, and each exception too, and see which of the five courses of action follows, and why.',
  controls: [
    ...POLICY.conditions.map((c, i) => ({ id: `c${i}`, label: `(${ROMAN[i]}) ${c.short}`, type: 'choice', options: CHOICES, default: 'met' })),
    ...POLICY.exceptions.map((e, j) => ({ id: `e${j}`, label: `Exception (${LETTERS[j]}) for (${romanOf(e.replaces)}): ${e.short}`, type: 'choice', options: CHOICES, default: 'met' }))
  ],
  compute(values) {
    const cs = POLICY.conditions.map((c, i) => STATE[values[`c${i}`]]);
    const es = POLICY.exceptions.map((e, j) => STATE[values[`e${j}`]]);
    const d = decideFromStatuses(POLICY, cs, es);
    const k = OUTCOMES.indexOf(d.outcome);
    const failedIds = new Set(d.failed);
    const exceptionUsed = (e) => d.failed.length === 1 && failedIds.has(e.replaces);
    const metCount = cs.filter((s) => s === true).length;
    return {
      numbers: {
        outcome: d.outcome,
        failed: d.failed.length,
        unknown: d.unknown.length,
        exceptionsMet: es.filter((s) => s === true).length,
        bothExceptionsCover: POLICY.exceptions.every((e, j) => failedIds.has(e.replaces) && es[j] === true)
      },
      readouts: [
        { label: 'Course of action', value: SHORT[k] },
        { label: 'Conditions met', value: `${metCount} of ${cs.length}` },
        { label: 'Not met', value: d.failed.length ? list(d.failed) : 'none' },
        { label: 'Not given', value: d.unknown.length ? list(d.unknown) : 'none' }
      ],
      plot: {
        kind: 'eligibility',
        conditions: POLICY.conditions.map((c, i) => ({ label: `(${ROMAN[i]})`, text: c.short, state: values[`c${i}`] })),
        exceptions: POLICY.exceptions.map((e, j) => ({
          label: `(${LETTERS[j]})`,
          text: `Instead of (${romanOf(e.replaces)}): ${e.short}`,
          state: values[`e${j}`],
          used: exceptionUsed(e),
          refer: POLICY.authorities[e.refer]
        })),
        outcomes: SHORT.map((text, i) => ({ text, chosen: i === k })),
        message: reasonText(d),
        summary: `Conditions: ${POLICY.conditions.map((c, i) => `(${ROMAN[i]}) ${values[`c${i}`]}`).join(', ')}. Exceptions: ${POLICY.exceptions.map((e, j) => `(${LETTERS[j]}) ${values[`e${j}`]}`).join(', ')}. Decision: ${TEXTS[k]}.`
      },
      insight:
        d.reason === 'two-failed'
          ? 'Two failures sink the case even when each has an exception: "all the conditions except (i)" means every other one is met.'
          : d.reason === 'failed-no-exception' && d.unknown.length
            ? 'A definite failure with no exception settles the case: the missing fact cannot rescue it, so this is not "data inadequate".'
            : d.reason === 'condition-unknown'
              ? 'A fact that is not given is not a failure. Mark it "?" and the answer is "data inadequate", unless something else definitely fails.'
              : d.reason === 'exception-met'
                ? 'An exception refers the case to an authority; it never makes the candidate "selected".'
                : 'Exceptions only matter when exactly one condition fails. Try failing (i) or (iv), then change the exception for it.'
    };
  },
  tasks: [
    {
      id: 'refer-gm',
      prompt: 'Make the case go to the General Manager.',
      check: (values, n) => n.outcome === 'refer0',
      solution: { c0: 'not', e0: 'met' }
    },
    {
      id: 'two-failures',
      prompt: 'Fail both conditions that have exceptions, with both exceptions met. What happens?',
      check: (values, n) => n.bothExceptionsCover && n.outcome === 'not',
      solution: { c0: 'not', c3: 'not', e0: 'met', e1: 'met' }
    },
    {
      id: 'missing-decided',
      prompt: 'Leave one condition "not given" and still get a definite decision.',
      check: (values, n) => n.unknown > 0 && n.outcome !== 'inadequate',
      solution: { c1: 'not', c2: 'unknown' }
    }
  ]
};

export const eligibilitySims = [eligibilityChecker];
