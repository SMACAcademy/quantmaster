/**
 * The hand-written time-sequence questions in structured form, for
 * tests/time-sequence.test.js. Each entry holds only what the question states
 * (times "HH:MM" on a 24-hour clock, "29:25" being 5:25 a.m. the next day);
 * the test re-solves it by enumerating minutes, days or dates, and checks that
 * the printed text states these facts and that the keyed option is the solution.
 *
 *   chain   events tied by "a is d minutes after b" ([a, b, d]: t(a) − t(b) = d)
 *           and known times; ask a time, a gap, or who is first or last
 *   bus     departures every `interval` minutes
 *   days    a known day at one offset from today; ask the day at another
 *   memory  each person's conditions on a date (or a weekday of one week)
 *   month   a known date's weekday; ask a weekday's dates
 *   watch   fast or slow watches and clocks, and what their owners believe
 */

export const TIME_SEQUENCE_QUESTIONS = [
  {
    id: 'q-001', kind: 'chain', known: { Kavya: '09:50' },
    rels: [['Kavya', 'meeting', 25], ['meeting', 'Ravi', 10]],
    ask: { time: 'Ravi' }, mentions: ['9:50 a.m.', '25 minutes late', '10 minutes before']
  },
  { id: 'q-002', kind: 'days', known: { offset: -2, day: 'Thursday' }, ask: 2, mentions: ['day before yesterday was Thursday', 'day after tomorrow'] },
  {
    id: 'q-003', kind: 'memory', domain: 'date',
    people: [[['after', 13], ['before', 17]], [['after', 15], ['before', 19]]],
    mentions: ['after the 13th but before the 17th', 'after the 15th but before the 19th']
  },
  { id: 'q-004', kind: 'bus', interval: 20, ago: 8, next: '10:15', ask: 'said', mentions: ['every 20 minutes', '8 minutes ago', '10:15 a.m.'] },
  {
    id: 'q-005', kind: 'chain', known: { leave: '22:50', arrive: '29:25' }, rels: [],
    ask: { gap: ['arrive', 'leave'] }, mentions: ['10:50 p.m.', '5:25 a.m. the next day']
  },
  {
    id: 'q-006', kind: 'chain', known: { Asha: '08:45' },
    rels: [['Bala', 'Asha', 20], ['Bala', 'Chitra', 10], ['Deepak', 'Chitra', 15]],
    ask: { last: ['Asha', 'Bala', 'Chitra', 'Deepak'] }, mentions: ['8:45 a.m.', '20 minutes after Asha', '10 minutes before Bala', '15 minutes after Chitra']
  },
  {
    id: 'q-007', kind: 'watch', mode: 'walk', fast: 10, shows: '07:55', walk: 12, bus: '07:50',
    mentions: ['10 minutes fast', '7:55 a.m.', '7:50 a.m.', '12 minutes']
  },
  {
    id: 'q-008', kind: 'memory', domain: 'week',
    people: [[['after', 'Tuesday'], ['before', 'Saturday']], [['after', 'Monday'], ['before', 'Friday'], ['not', 'Wednesday']]],
    mentions: ['after Tuesday but before Saturday', 'after Monday but before Friday, and not on Wednesday']
  },
  { id: 'q-009', kind: 'bus', interval: 35, ago: 12, next: '16:05', delay: 9, ask: 'wait', mentions: ['every 35 minutes', '12 minutes after', '4:05 p.m.', '9 minutes late'] },
  { id: 'q-010', kind: 'days', known: { offset: 4, day: 'Sunday' }, ask: -3, mentions: ['three days after tomorrow will be Sunday', 'two days before yesterday'] },
  {
    id: 'q-011', kind: 'chain', known: { start: '18:35' },
    rels: [['end', 'start', 170], ['in', 'start', 20], ['end', 'out', 35]],
    ask: { gap: ['out', 'in'] }, mentions: ['6:35 p.m.', '2 hours 50 minutes', '20 minutes after', '35 minutes']
  },
  {
    id: 'q-012', kind: 'watch', mode: 'belief', people: [{ name: 'Sunil', actual: -6, belief: 4 }], target: '09:30', ask: 'time',
    mentions: ['6 minutes slow', '4 minutes fast', '9:30 a.m.']
  },
  { id: 'q-013', kind: 'month', date: 3, day: 'Friday', length: 30, ask: { last: 'Monday' }, mentions: ['3rd', 'Friday', '30 days', 'last Monday'] },
  {
    id: 'q-014', kind: 'chain', known: { Jaya: '19:20' }, window: ['19:00', '20:00'],
    rels: [['Hari', 'Gita', 25], ['Hari', 'Imran', 10], ['Imran', 'Jaya', 5]],
    ask: { first: ['Gita', 'Hari', 'Imran', 'Jaya'], withTime: true }, mentions: ['7:20 p.m.', '25 minutes after Gita', '10 minutes before Hari', '5 minutes after Jaya']
  },
  {
    id: 'q-015', kind: 'memory', domain: 'date',
    people: [[['after', 10], ['before', 16]], [['notBefore', 13], ['notAfter', 20]], [['odd'], ['not', 13]]],
    mentions: ['after the 10th but before the 16th', 'not before the 13th and not after the 20th', 'odd date, but not the 13th']
  },
  {
    id: 'q-016', kind: 'chain', known: { scheduled: '14:30' },
    rels: [['scheduled', 'arrive', 20], ['start', 'scheduled', 25], ['end', 'start', 100], ['leave', 'end', 30]],
    ask: { gap: ['leave', 'arrive'] }, mentions: ['2:30 p.m.', '20 minutes early', '25 minutes late', '1 hour 40 minutes', '30 minutes after']
  },
  { id: 'q-017', kind: 'bus', interval: 25, first: '06:10', arrive: '09:12', ask: 'waitFromFirst', mentions: ['every 25 minutes', '6:10 a.m.', '9:12 a.m.'] },
  {
    id: 'q-018', kind: 'watch', mode: 'gain', set: '08:00', gain: 4, shows: '16:48', due: '16:30',
    mentions: ['8:00 a.m.', '4 minutes every hour', '4:48 p.m.', '4:30 p.m.']
  },
  { id: 'q-019', kind: 'days', known: { offset: 2, day: 'Saturday', shift: -3 }, ask: 2, mentions: ['day after tomorrow is three days before Saturday', 'four days after the day before yesterday'] },
  {
    id: 'q-020', kind: 'memory', domain: 'date', firstDay: 'Saturday',
    people: [[['after', 9], ['before', 14]], [['weekday', 'Thursday']]],
    mentions: ['after the 9th but before the 14th', 'Thursday', '1st of that month was a Saturday']
  },
  {
    id: 'q-021', kind: 'watch', mode: 'belief', target: '18:00', ask: 'meet',
    people: [{ name: 'Mohan', actual: 8, belief: -4 }, { name: 'Leela', actual: -5, belief: 0 }],
    mentions: ['8 minutes fast', '4 minutes slow', '5 minutes slow', 'thinks it is correct', '6:00 p.m.']
  }
];
