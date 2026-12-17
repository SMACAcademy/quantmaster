/**
 * Eligibility tests (decision making), the bank-exam format: a block of
 * conditions a candidate must meet on a given date, exceptions that send a
 * case to an authority instead of rejecting it, and five outcomes printed in a
 * fixed order (selected; not selected; refer to authority 1; refer to
 * authority 2; data inadequate).
 *
 * A policy is
 *   { asOn: 'YYYY-MM-DD', authorities: [name, name],
 *     conditions: [{ id, test }],
 *     exceptions: [{ replaces: conditionId, tests: [test, ...], refer: 0 | 1 }] }
 * and a test is one of
 *   { kind: 'age', min?, max? }               completed years on `asOn`, from the candidate's `dob`
 *   { kind: 'since', field, min?, max? }      completed years on `asOn` since the date in `field`
 *   { kind: 'num', field, min?, max?, minStrict?, maxStrict? }
 *                                             a number (marks, years); strict means "more than" / "less than"
 *   { kind: 'flag', field, value? }           a yes/no fact that must equal `value` (default true)
 * A candidate is a plain object of facts ({ dob, grad: 58, bond: true, ... });
 * a fact that is not given is simply absent.
 *
 * The reading every bank paper uses: an exception applies only when the
 * candidate meets every OTHER condition ("fulfils all the conditions except
 * (ii), but ..."), so it replaces exactly one condition. One condition may have
 * at most one exception.
 *
 * Two independent deciders, held to each other by the tests:
 *   decide        three-valued logic on the facts: each condition met, failed
 *                 or unknown; one definite failure with no rescue decides the
 *                 case even when other facts are missing.
 *   decideByCases fills every missing fact with every value that matters (each
 *                 side of every threshold, both answers to a yes/no), decides
 *                 each complete case by "is there an exception whose other
 *                 conditions all hold?", reads ages as birth-date cut-offs
 *                 rather than by subtraction, and answers "data inadequate"
 *                 exactly when the cases disagree.
 */

export const OUTCOMES = ['selected', 'not', 'refer0', 'refer1', 'inadequate'];

/** The five printed options, in their fixed order. */
export function outcomeTexts(authorities) {
  return [
    'The candidate is to be selected',
    'The candidate is not to be selected',
    `The case is to be referred to the ${authorities[0]}`,
    `The case is to be referred to the ${authorities[1]}`,
    'The data provided are not adequate to take a decision'
  ];
}

export const outcomeText = (authorities, outcome) => outcomeTexts(authorities)[OUTCOMES.indexOf(outcome)];

/* ------------------------------ dates ------------------------------ */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function parseDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || '');
  if (!m) throw new Error(`bad date ${text}`);
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
}

const pad = (n) => String(n).padStart(2, '0');
export const dateKey = ({ y, m, d }) => `${y}-${pad(m)}-${pad(d)}`;

/** "14 August 1996" */
export function dateText(text) {
  const { y, m, d } = parseDate(text);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** Completed years from `from` to `to` (both 'YYYY-MM-DD'): the age on a date. */
export function completedYears(from, to) {
  const a = parseDate(from);
  const b = parseDate(to);
  let years = b.y - a.y;
  if (b.m < a.m || (b.m === a.m && b.d < a.d)) years -= 1;
  return years;
}

/** Days in a month (1-based). */
const monthDays = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** A date moved by whole days. */
export function addDays(text, days) {
  const { y, m, d } = parseDate(text);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return dateKey({ y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() });
}

/** The same day `years` years earlier or later (29 February becomes 28 February). */
export function addYears(text, years) {
  const { y, m, d } = parseDate(text);
  return dateKey({ y: y + years, m, d: Math.min(d, monthDays(y + years, m)) });
}

/* ------------------------------ decide: three-valued ------------------------------ */

function inRange(value, { min, max, minStrict, maxStrict }) {
  if (min !== undefined && (minStrict ? !(value > min) : !(value >= min))) return false;
  if (max !== undefined && (maxStrict ? !(value < max) : !(value <= max))) return false;
  return true;
}

/** One test on one candidate: true, false, or null when the fact it needs is not given. */
export function testStatus(test, candidate, asOn) {
  switch (test.kind) {
    case 'age':
      if (candidate.dob === undefined) return null;
      return inRange(completedYears(candidate.dob, asOn), test);
    case 'since':
      if (candidate[test.field] === undefined) return null;
      return inRange(completedYears(candidate[test.field], asOn), test);
    case 'num':
      if (candidate[test.field] === undefined) return null;
      return inRange(candidate[test.field], test);
    case 'flag':
      if (candidate[test.field] === undefined) return null;
      return candidate[test.field] === (test.value ?? true);
    default:
      throw new Error(`unknown test ${test.kind}`);
  }
}

/** Several tests that must all hold: false if any fails, null if none fails but one is unknown. */
export function allStatus(tests, candidate, asOn) {
  const s = tests.map((t) => testStatus(t, candidate, asOn));
  if (s.includes(false)) return false;
  if (s.includes(null)) return null;
  return true;
}

export function checkPolicy(policy) {
  const ids = policy.conditions.map((c) => c.id);
  if (new Set(ids).size !== ids.length) throw new Error('duplicate condition ids');
  const replaced = policy.exceptions.map((e) => e.replaces);
  if (new Set(replaced).size !== replaced.length) throw new Error('two exceptions for one condition');
  for (const e of policy.exceptions) {
    if (!ids.includes(e.replaces)) throw new Error(`exception for unknown condition ${e.replaces}`);
    if (e.refer !== 0 && e.refer !== 1) throw new Error('refer must be 0 or 1');
  }
  return true;
}

/**
 * Every condition's status, and the outcome with the reason for it.
 * Returns { outcome, statuses: [{ id, status }], failed: [ids], unknown: [ids],
 *           exception: { replaces, status } | null, reason }.
 */
export function decide(policy, candidate) {
  checkPolicy(policy);
  const statuses = policy.conditions.map((c) => ({ id: c.id, status: testStatus(c.test, candidate, policy.asOn) }));
  const failed = statuses.filter((s) => s.status === false).map((s) => s.id);
  const unknown = statuses.filter((s) => s.status === null).map((s) => s.id);
  const base = { statuses, failed, unknown, exception: null };
  if (failed.length >= 2) return { ...base, outcome: 'not', reason: 'two-failed' };
  if (failed.length === 1) {
    const exception = policy.exceptions.find((e) => e.replaces === failed[0]);
    if (!exception) return { ...base, outcome: 'not', reason: 'failed-no-exception' };
    const status = allStatus(exception.tests, candidate, policy.asOn);
    const ex = { replaces: exception.replaces, refer: exception.refer, status };
    if (status === false) return { ...base, exception: ex, outcome: 'not', reason: 'exception-failed' };
    if (status === null) return { ...base, exception: ex, outcome: 'inadequate', reason: 'exception-unknown' };
    if (unknown.length) return { ...base, exception: ex, outcome: 'inadequate', reason: 'other-unknown' };
    return { ...base, exception: ex, outcome: `refer${exception.refer}`, reason: 'exception-met' };
  }
  if (unknown.length) return { ...base, outcome: 'inadequate', reason: 'condition-unknown' };
  return { ...base, outcome: 'selected', reason: 'all-met' };
}

/**
 * The same decision from the statuses alone (met / failed / unknown for each
 * condition, and for each exception's tests together), for the simulation.
 * `conditions` and `exceptions` are arrays of true / false / null in policy order.
 */
export function decideFromStatuses(policy, conditions, exceptions) {
  const facts = {};
  const shadow = {
    asOn: '2000-01-01',
    authorities: policy.authorities,
    conditions: policy.conditions.map((c, i) => {
      facts[`c${i}`] = conditions[i] === null ? undefined : conditions[i];
      return { id: c.id, test: { kind: 'flag', field: `c${i}` } };
    }),
    exceptions: policy.exceptions.map((e, i) => {
      facts[`e${i}`] = exceptions[i] === null ? undefined : exceptions[i];
      return { replaces: e.replaces, refer: e.refer, tests: [{ kind: 'flag', field: `e${i}` }] };
    })
  };
  return decide(shadow, facts);
}

/* ------------------------------ decideByCases: every completion ------------------------------ */

const dateNum = (text) => {
  const { y, m, d } = parseDate(text);
  return y * 10000 + m * 100 + d;
};

/**
 * Whether a span of completed years since `from` lies in the range on `asOn`,
 * read as cut-off dates: at least k years means `from` is on or before the
 * date k years before `asOn`; at most k years means `from` is after the date
 * k + 1 years before it.
 */
function yearsInRange(from, asOn, { min, max, minStrict, maxStrict }) {
  const { y, m, d } = parseDate(asOn);
  const cut = (k) => (y - k) * 10000 + m * 100 + d;
  const f = dateNum(from);
  const lo = min === undefined ? undefined : minStrict ? min + 1 : min;
  const hi = max === undefined ? undefined : maxStrict ? max - 1 : max;
  if (lo !== undefined && !(f <= cut(lo))) return false;
  if (hi !== undefined && !(f > cut(hi + 1))) return false;
  return true;
}

function holds(test, facts, asOn) {
  if (test.kind === 'age') return yearsInRange(facts.dob, asOn, test);
  if (test.kind === 'since') return yearsInRange(facts[test.field], asOn, test);
  if (test.kind === 'num') {
    const v = facts[test.field];
    const lowOk = test.min === undefined || (test.minStrict ? v > test.min : v >= test.min);
    const highOk = test.max === undefined || (test.maxStrict ? v < test.max : v <= test.max);
    return lowOk && highOk;
  }
  return facts[test.field] === (test.value ?? true);
}

/** The fact each test reads. */
const fieldOf = (test) => (test.kind === 'age' ? 'dob' : test.field);

/** Values worth trying for a missing fact: each side of every threshold any test sets on it. */
function trialValues(field, tests, asOn) {
  const mine = tests.filter((t) => fieldOf(t) === field);
  if (mine.some((t) => t.kind === 'flag')) return [true, false];
  const bounds = mine.flatMap((t) => [t.min, t.max].filter((b) => b !== undefined));
  if (mine.some((t) => t.kind === 'age' || t.kind === 'since')) {
    // Birth (or joining) dates just either side of each cut-off, and far away on both sides.
    const out = new Set([addYears(asOn, -200), asOn]);
    for (const b of bounds) for (const k of [b - 1, b, b + 1, b + 2]) for (const shift of [-1, 0, 1]) out.add(addDays(addYears(asOn, -k), shift));
    return [...out];
  }
  const out = new Set([0, 1e6]);
  for (const b of bounds) for (const v of [b - 1, b - 0.5, b, b + 0.5, b + 1]) if (v >= 0) out.add(v);
  return [...out];
}

/** The outcome when every fact is known: selected, else the one exception that rescues, else not. */
function completeOutcome(policy, facts) {
  const ok = new Map(policy.conditions.map((c) => [c.id, holds(c.test, facts, policy.asOn)]));
  if ([...ok.values()].every(Boolean)) return 'selected';
  const rescues = policy.exceptions.filter(
    (e) => policy.conditions.every((c) => c.id === e.replaces || ok.get(c.id)) && e.tests.every((t) => holds(t, facts, policy.asOn))
  );
  const referred = new Set(rescues.map((e) => `refer${e.refer}`));
  if (referred.size > 1) return 'conflict';
  return referred.size ? [...referred][0] : 'not';
}

export function decideByCases(policy, candidate) {
  const tests = [...policy.conditions.map((c) => c.test), ...policy.exceptions.flatMap((e) => e.tests)];
  const fields = [...new Set(tests.map(fieldOf))];
  const missing = fields.filter((f) => candidate[f] === undefined);
  let cases = [{ ...candidate }];
  for (const f of missing) {
    const values = trialValues(f, tests, policy.asOn);
    cases = cases.flatMap((c) => values.map((v) => ({ ...c, [f]: v })));
  }
  const outcomes = new Set(cases.map((c) => completeOutcome(policy, c)));
  if (outcomes.has('conflict')) return 'conflict';
  return outcomes.size === 1 ? [...outcomes][0] : 'inadequate';
}

/* ------------------------------ words ------------------------------ */

export const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii'];
export const LETTERS = ['a', 'b', 'c', 'd'];

/**
 * The printed block: the intro, the numbered conditions, the lettered
 * exceptions and the standing instruction. A policy for printing also carries
 * `intro`, and `text` on every condition and exception.
 */
export function policyContext(policy) {
  const n = policy.conditions.length;
  const m = policy.exceptions.length;
  return [
    `${policy.intro}:`,
    ...policy.conditions.map((c, i) => `(${ROMAN[i]}) ${c.text}${i < n - 1 ? ';' : '.'}`),
    'However, if a candidate fulfils all these conditions except',
    ...policy.exceptions.map((e, j) => `(${LETTERS[j]}) ${e.text}, the case is to be referred to the ${policy.authorities[e.refer]}${j < m - 1 ? ';' : '.'}`),
    `Do not assume anything that is not given. All the cases are as on ${dateText(policy.asOn)}. Decide the course of action for each candidate.`
  ].join('\n');
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What the candidate's facts say for one test, in words. */
function factWords(test, candidate, asOn, fields) {
  const field = fieldOf(test);
  const v = candidate[field];
  if (v === undefined) return 'not given';
  if (test.kind === 'age') return `born ${dateText(v)}, so ${completedYears(v, asOn)} on ${dateText(asOn)}`;
  if (test.kind === 'since') return `since ${dateText(v)}, so ${plural(completedYears(v, asOn), 'completed year')} by ${dateText(asOn)}`;
  return fields[field]?.show ? fields[field].show(v) : String(v);
}


/**
 * Worked solution for one candidate: the step per condition, the exception
 * check, the conclusion, and a sentence on why each other option is wrong.
 * `fields` maps a fact to { label, show(value) }.
 */
export function explain(policy, candidate, { name, fields }) {
  const d = decide(policy, candidate);
  const { asOn, authorities } = policy;
  const roman = (id) => ROMAN[policy.conditions.findIndex((c) => c.id === id)];
  const label = (c) => fields[fieldOf(c.test)]?.label || c.id;
  // At most five steps: the conditions met, not met and not given, the exception, the decision.
  const line = (i) => `(${ROMAN[i]}) ${label(policy.conditions[i])}: ${factWords(policy.conditions[i].test, candidate, asOn, fields)} (needed: ${policy.conditions[i].need})`;
  const group = (status) => policy.conditions.map((c, i) => i).filter((i) => d.statuses[i].status === status);
  const steps = [];
  if (group(true).length) steps.push(`Met: ${group(true).map(line).join('; ')}.`);
  if (group(false).length) steps.push(`Not met: ${group(false).map(line).join('; ')}.`);
  if (group(null).length) steps.push(`Not given: ${group(null).map((i) => `(${ROMAN[i]}) ${label(policy.conditions[i]).toLowerCase()}`).join('; ')}, so ${group(null).length === 1 ? 'that condition' : 'those conditions'} cannot be checked.`);

  const exIndex = d.exception ? policy.exceptions.findIndex((e) => e.replaces === d.exception.replaces) : -1;
  const ex = exIndex >= 0 ? policy.exceptions[exIndex] : null;
  const failedText = d.failed.map((id) => `(${roman(id)})`).join(' and ');
  const unknownText = d.unknown.map((id) => `(${roman(id)})`).join(' and ');
  const conds = (ids) => (ids.length === 1 ? 'condition' : 'conditions');
  const failedNot = `${conds(d.failed)} ${failedText} ${d.failed.length === 1 ? 'is' : 'are'} not met`;
  const unknownCannot = `${conds(d.unknown)} ${unknownText} cannot be`;
  const missingLabels = d.unknown.map((id) => label(policy.conditions.find((c) => c.id === id)).toLowerCase()).join(' and ');
  if (ex) {
    const detail = ex.tests.map((t) => factWords(t, candidate, asOn, fields)).join(' and ');
    steps.push(`Exception (${LETTERS[exIndex]}) replaces condition (${roman(ex.replaces)}) and needs ${ex.need}. ${name}: ${detail}, so the exception is ${d.exception.status === true ? 'met' : d.exception.status === false ? 'not met' : 'impossible to check'}.`);
  }
  const conclusion = {
    'all-met': `Every condition is met, so ${name} is to be selected.`,
    'condition-unknown': `No condition fails, but ${unknownCannot} checked, so the data are not adequate.`,
    'failed-no-exception': `Condition ${failedText} is not met and no exception replaces it, so ${name} is not to be selected${d.unknown.length ? ', whatever the missing facts say' : ''}.`,
    'two-failed': `Conditions ${failedText} are ${d.failed.length === 2 ? 'both' : 'all'} not met. An exception applies only when every other condition is met, so ${name} is not to be selected.`,
    'exception-failed': `Condition ${failedText} is not met and the exception that replaces it is not met either, so ${name} is not to be selected.`,
    'exception-unknown': `Condition ${failedText} is not met, and whether exception (${LETTERS[exIndex]}) applies cannot be checked from the facts given, so the data are not adequate.`,
    'other-unknown': `Exception (${LETTERS[exIndex]}) would cover condition ${failedText}, but it needs every other condition met, and ${unknownCannot} checked: the data are not adequate.`,
    'exception-met': `Only condition ${failedText} fails and exception (${LETTERS[exIndex]}) replaces it, so the case is to be referred to the ${authorities[ex?.refer ?? 0]}.`
  }[d.reason];
  steps.push(conclusion);

  const texts = outcomeTexts(authorities);
  const why = {};
  for (const outcome of OUTCOMES) {
    if (outcome === d.outcome) continue;
    let reason;
    if (outcome === 'selected') {
      reason = d.failed.length ? failedNot : `${unknownCannot} confirmed from the facts given`;
    } else if (outcome === 'not') {
      if (d.outcome === 'selected') reason = 'no condition fails';
      else if (d.reason === 'exception-met') reason = `it ignores exception (${LETTERS[exIndex]}), which replaces condition ${failedText}`;
      else if (d.reason === 'condition-unknown') reason = `it treats the missing ${missingLabels} as a failure, but a fact that is not given has not failed`;
      else if (d.reason === 'exception-unknown') reason = `it assumes exception (${LETTERS[exIndex]}) fails, but the facts it needs are not given`;
      else reason = `exception (${LETTERS[exIndex]}) is met, and it is the missing ${missingLabels}, not a failure, that stops the referral`;
    } else if (outcome === 'inadequate') {
      reason = d.unknown.length ? `the ${missingLabels} ${d.unknown.length === 1 ? 'is' : 'are'} not given, but ${conds(d.failed)} ${failedText} ${d.failed.length === 1 ? 'fails and decides' : 'fail and decide'} the case anyway` : 'every fact the decision needs is given';
    } else {
      const k = Number(outcome.slice(-1));
      const j = policy.exceptions.findIndex((e) => e.refer === k);
      const e = policy.exceptions[j];
      const r = roman(e.replaces);
      const st = d.statuses.find((s) => s.id === e.replaces).status;
      if (st !== false) reason = `exception (${LETTERS[j]}) only replaces condition (${r}), which ${st === true ? `${name} meets` : 'is not shown to fail'}`;
      else if (d.reason === 'two-failed') reason = `exception (${LETTERS[j]}) needs every other condition met, but condition ${d.failed.filter((id) => id !== e.replaces).map((id) => `(${roman(id)})`).join(' and ')} also ${d.failed.length > 2 ? 'fail' : 'fails'}`;
      else if (d.reason === 'exception-failed') reason = `exception (${LETTERS[j]}) needs ${e.need}, which ${name} does not have`;
      else if (d.reason === 'exception-unknown') reason = `exception (${LETTERS[j]}) needs ${e.need}, and that is not given`;
      else reason = `exception (${LETTERS[j]}) needs every other condition met, and ${unknownCannot} checked`;
    }
    why[outcome] = `"${texts[OUTCOMES.indexOf(outcome)]}" is wrong: ${reason}.`;
  }
  return { decision: d, steps, conclusion, why };
}
