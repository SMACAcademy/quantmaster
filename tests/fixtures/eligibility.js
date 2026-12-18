/**
 * The hand-written eligibility-tests questions in structured form (see
 * tests/eligibility-tests.test.js).
 *
 * POLICIES: each block of conditions. `conditions` and `exceptions` carry the
 * exact printed wording (`text`) beside the rule the engine reads (`test`,
 * `tests`); the question's context must print every line word for word.
 * `fields` says how each fact is written in a candidate's description: `show`
 * writes a fact in the worked solution, and must appear in the description when
 * the fact is a number or a date; `word` must appear when a fact is given and
 * must NOT appear when it is not (so a missing fact is really missing).
 *
 * QUESTIONS: one candidate each: the policy, the facts, the hand-written
 * description, and the keyed outcome (selected, not, refer0, refer1,
 * inadequate). `note` is the trap the question is built on.
 */

import { dateText } from '../../src/utils/reasoning/eligibility.js';

const pct = (v) => `${v}%`;
const yrs = (v) => `${v} year${v === 1 ? '' : 's'}`;
const born = (v) => `born on ${dateText(v)}`;
const since = (v) => dateText(v);
const flag = (yes, no) => (v) => (v ? yes : no);

export const POLICIES = {
  sales: {
    intro: 'A company is recruiting Sales Officers. A candidate must',
    asOn: '2025-06-01',
    authorities: ['Regional Manager', 'Sales Director'],
    conditions: [
      { id: 'age', text: 'be at least 21 and not more than 28 years old on 1 June 2025 (age in completed years)', test: { kind: 'age', min: 21, max: 28 }, need: '21 to 28' },
      { id: 'grad', text: 'be a graduate with at least 50% marks', test: { kind: 'num', field: 'grad', min: 50 }, need: 'at least 50%' },
      { id: 'test', text: 'have secured at least 40% marks in the selection test', test: { kind: 'num', field: 'test', min: 40 }, need: 'at least 40%' },
      { id: 'travel', text: 'be willing to work in any district of the state', test: { kind: 'flag', field: 'travel' }, need: 'willing' }
    ],
    exceptions: [
      { replaces: 'grad', refer: 0, text: 'condition (ii), but has a postgraduate degree with at least 55% marks', tests: [{ kind: 'num', field: 'pg', min: 55 }], need: 'postgraduate degree with at least 55%' },
      { replaces: 'test', refer: 1, text: 'condition (iii), but has at least 2 years of experience in sales', tests: [{ kind: 'num', field: 'salesExp', min: 2 }], need: 'at least 2 years in sales' }
    ],
    fields: {
      dob: { label: 'Age', show: born },
      grad: { label: 'Graduation', show: pct, word: 'graduat' },
      pg: { label: 'Postgraduate degree', show: pct, word: 'postgraduate' },
      test: { label: 'Selection test', show: pct, word: 'selection test' },
      salesExp: { label: 'Sales experience', show: yrs, word: 'sales' },
      travel: { label: 'Willingness to work in any district', show: flag('willing', 'not willing'), word: 'district' }
    }
  },
  library: {
    intro: 'A university is recruiting Library Assistants. A candidate must',
    asOn: '2024-08-01',
    authorities: ['Chief Librarian', 'Registrar'],
    conditions: [
      { id: 'age', text: 'be at least 20 and not more than 25 years old on 1 August 2024 (age in completed years)', test: { kind: 'age', min: 20, max: 25 }, need: '20 to 25' },
      { id: 'xii', text: 'have passed Class XII with at least 55% marks', test: { kind: 'num', field: 'xii', min: 55 }, need: 'at least 55%' },
      { id: 'cert', text: 'hold a certificate in library science', test: { kind: 'flag', field: 'cert' }, need: 'a certificate' }
    ],
    exceptions: [
      { replaces: 'xii', refer: 0, text: 'condition (ii), but holds a diploma in computer applications', tests: [{ kind: 'flag', field: 'dca' }], need: 'a diploma in computer applications' },
      { replaces: 'cert', refer: 1, text: 'condition (iii), but has at least 1 year of experience in a library', tests: [{ kind: 'num', field: 'libExp', min: 1 }], need: 'at least 1 year in a library' }
    ],
    fields: {
      dob: { label: 'Age', show: born },
      xii: { label: 'Class XII', show: pct, word: 'XII' },
      cert: { label: 'Certificate in library science', show: flag('holds one', 'does not hold one'), word: 'certificate' },
      dca: { label: 'Computer diploma', show: flag('diploma in computer applications', 'no diploma'), word: 'diploma' },
      libExp: { label: 'Library experience', show: yrs, word: 'experience' }
    }
  },
  engineers: {
    intro: 'A power company is recruiting Junior Engineers. A candidate must',
    asOn: '2025-04-01',
    authorities: ['Chief Engineer', 'Managing Director'],
    conditions: [
      { id: 'eng', text: 'have an engineering degree with at least 60% marks', test: { kind: 'num', field: 'eng', min: 60 }, need: 'at least 60%' },
      { id: 'exp', text: 'have at least 1 year of work experience', test: { kind: 'num', field: 'exp', min: 1 }, need: 'at least 1 year' },
      { id: 'test', text: 'have secured at least 50% marks in the written test', test: { kind: 'num', field: 'test', min: 50 }, need: 'at least 50%' }
    ],
    exceptions: [
      { replaces: 'eng', refer: 0, text: 'condition (i), but has a postgraduate degree in engineering', tests: [{ kind: 'flag', field: 'mtech' }], need: 'a postgraduate degree in engineering' },
      { replaces: 'exp', refer: 1, text: 'condition (ii), but has a GATE score of at least 600', tests: [{ kind: 'num', field: 'gate', min: 600 }], need: 'GATE at least 600' }
    ],
    fields: {
      eng: { label: 'Engineering degree', show: pct, word: 'degree' },
      exp: { label: 'Work experience', show: yrs, word: 'experience' },
      test: { label: 'Written test', show: pct, word: 'written test' },
      mtech: { label: 'Postgraduate degree', show: flag('postgraduate degree in engineering', 'no postgraduate degree'), word: 'postgraduate' },
      gate: { label: 'GATE score', show: (v) => String(v), word: 'GATE' }
    }
  },
  scholarship: {
    intro: 'A college awards a merit scholarship. A student must',
    asOn: '2025-07-01',
    authorities: ['Dean', 'Principal'],
    conditions: [
      { id: 'final', text: 'have scored more than 75% marks in the final examination', test: { kind: 'num', field: 'final', min: 75, minStrict: true }, need: 'more than 75%' },
      { id: 'income', text: 'have a family income of not more than ₹6 lakh a year', test: { kind: 'num', field: 'income', max: 6 }, need: 'not more than ₹6 lakh' },
      { id: 'att', text: 'have an attendance of at least 80%', test: { kind: 'num', field: 'att', min: 80 }, need: 'at least 80%' }
    ],
    exceptions: [
      { replaces: 'final', refer: 0, text: 'condition (i), but has won a medal at a state-level sports meet', tests: [{ kind: 'flag', field: 'medal' }], need: 'a state-level medal' },
      { replaces: 'att', refer: 1, text: 'condition (iii), but has a medical certificate for the days missed', tests: [{ kind: 'flag', field: 'medical' }], need: 'a medical certificate' }
    ],
    fields: {
      final: { label: 'Final examination', show: pct, word: 'final' },
      income: { label: 'Family income', show: (v) => `₹${v} lakh`, word: 'income' },
      att: { label: 'Attendance', show: pct, word: 'attendance' },
      medal: { label: 'State-level medal', show: flag('won a medal at a state-level meet', 'no medal'), word: 'medal' },
      medical: { label: 'Medical certificate', show: flag('medical certificate', 'no medical certificate'), word: 'medical' }
    }
  },
  bankPO: {
    intro: 'A bank is recruiting Probationary Officers. A candidate must',
    asOn: '2024-10-01',
    authorities: ['General Manager', 'Executive Director'],
    conditions: [
      { id: 'grad', text: 'be a graduate with at least 60% marks', test: { kind: 'num', field: 'grad', min: 60 }, need: 'at least 60%' },
      { id: 'age', text: 'be at least 21 and not more than 30 years old on 1 October 2024 (age in completed years)', test: { kind: 'age', min: 21, max: 30 }, need: '21 to 30' },
      { id: 'bexp', text: 'have at least 2 years of work experience in a bank', test: { kind: 'num', field: 'bexp', min: 2 }, need: 'at least 2 years' },
      { id: 'test', text: 'have secured at least 45% marks in the written test', test: { kind: 'num', field: 'test', min: 45 }, need: 'at least 45%' },
      { id: 'iv', text: 'have secured at least 40% marks in the interview', test: { kind: 'num', field: 'iv', min: 40 }, need: 'at least 40%' }
    ],
    exceptions: [
      { replaces: 'grad', refer: 0, text: 'condition (i), but has a postgraduate degree in commerce or economics with at least 65% marks', tests: [{ kind: 'num', field: 'pg', min: 65 }], need: 'postgraduate degree with at least 65%' },
      {
        replaces: 'test',
        refer: 1,
        text: 'condition (iv), but has secured at least 40% marks in the written test and at least 60% marks in the interview',
        tests: [
          { kind: 'num', field: 'test', min: 40 },
          { kind: 'num', field: 'iv', min: 60 }
        ],
        need: 'written test at least 40% and interview at least 60%'
      }
    ],
    fields: {
      dob: { label: 'Age', show: born },
      grad: { label: 'Graduation', show: pct, word: 'graduat' },
      pg: { label: 'Postgraduate degree', show: pct, word: 'postgraduate' },
      bexp: { label: 'Bank experience', show: yrs, word: 'bank' },
      test: { label: 'Written test', show: pct, word: 'written test' },
      iv: { label: 'Interview', show: pct, word: 'interview' }
    }
  },
  ngo: {
    intro: 'A charity is recruiting Field Officers. A candidate must',
    asOn: '2025-01-01',
    authorities: ['Programme Director', 'Board of Trustees'],
    conditions: [
      { id: 'age', text: 'be at least 23 and not more than 32 years old on 1 January 2025 (age in completed years)', test: { kind: 'age', min: 23, max: 32 }, need: '23 to 32' },
      { id: 'msw', text: "hold a master's degree in social work", test: { kind: 'flag', field: 'msw' }, need: 'a social work degree' },
      { id: 'field', text: 'have at least 3 years of field experience', test: { kind: 'num', field: 'fieldExp', min: 3 }, need: 'at least 3 years' },
      { id: 'marathi', text: 'be able to speak Marathi', test: { kind: 'flag', field: 'marathi' }, need: 'speaks Marathi' }
    ],
    exceptions: [
      { replaces: 'msw', refer: 0, text: "condition (ii), but holds a master's degree in sociology", tests: [{ kind: 'flag', field: 'soc' }], need: "a master's in sociology" },
      {
        replaces: 'field',
        refer: 1,
        text: 'condition (iii), but has at least 2 years of field experience and a certificate in rural development',
        tests: [
          { kind: 'num', field: 'fieldExp', min: 2 },
          { kind: 'flag', field: 'rural' }
        ],
        need: 'at least 2 years and a rural development certificate'
      }
    ],
    fields: {
      dob: { label: 'Age', show: born },
      msw: { label: 'Social work degree', show: flag("master's degree in social work", "does not have a master's degree in social work"), word: 'social work' },
      soc: { label: 'Sociology degree', show: flag("master's degree in sociology", 'no sociology degree'), word: 'sociology' },
      fieldExp: { label: 'Field experience', show: yrs, word: 'field' },
      rural: { label: 'Rural development certificate', show: flag('certificate in rural development', 'no certificate'), word: 'rural' },
      marathi: { label: 'Marathi', show: flag('speaks Marathi', 'does not speak Marathi'), word: 'Marathi' }
    }
  },
  teachers: {
    intro: 'A school is recruiting Teachers. A candidate must',
    asOn: '2024-06-01',
    authorities: ['Principal', 'Managing Committee'],
    conditions: [
      { id: 'age', text: 'be not more than 35 years old on 1 June 2024 (age in completed years)', test: { kind: 'age', max: 35 }, need: 'not more than 35' },
      { id: 'bed', text: 'hold a B.Ed. degree', test: { kind: 'flag', field: 'bed' }, need: 'a B.Ed.' },
      { id: 'grad', text: 'be a graduate with at least 50% marks', test: { kind: 'num', field: 'grad', min: 50 }, need: 'at least 50%' },
      { id: 'texp', text: 'have at least 2 years of teaching experience', test: { kind: 'num', field: 'texp', min: 2 }, need: 'at least 2 years' }
    ],
    exceptions: [
      {
        replaces: 'age',
        refer: 1,
        text: 'condition (i), but is more than 35 and not more than 40 years old on that date and has at least 8 years of teaching experience',
        tests: [
          { kind: 'age', min: 35, minStrict: true, max: 40 },
          { kind: 'num', field: 'texp', min: 8 }
        ],
        need: 'age above 35 up to 40 and at least 8 years of teaching'
      },
      { replaces: 'texp', refer: 0, text: "condition (iv), but has a master's degree in the subject to be taught", tests: [{ kind: 'flag', field: 'ma' }], need: "a master's in the subject" }
    ],
    fields: {
      dob: { label: 'Age', show: born },
      bed: { label: 'B.Ed.', show: flag('holds one', 'does not hold one'), word: 'B.Ed' },
      grad: { label: 'Graduation', show: pct, word: 'graduat' },
      texp: { label: 'Teaching experience', show: yrs, word: 'teaching' },
      ma: { label: "Master's degree", show: flag("master's degree", "no master's degree"), word: "master's" }
    }
  },
  trainees: {
    intro: 'A company is recruiting Management Trainees. A candidate must',
    asOn: '2025-07-01',
    authorities: ['Vice-President (HR)', 'Chief Executive Officer'],
    conditions: [
      { id: 'age', text: 'be at least 22 and not more than 28 years old on 1 July 2025 (age in completed years)', test: { kind: 'age', min: 22, max: 28 }, need: '22 to 28' },
      { id: 'grad', text: 'be a graduate with at least 60% marks', test: { kind: 'num', field: 'grad', min: 60 }, need: 'at least 60%' },
      { id: 'mba', text: 'hold a postgraduate degree or diploma in management with at least 55% marks', test: { kind: 'num', field: 'mba', min: 55 }, need: 'at least 55%' },
      { id: 'work', text: 'have at least 1 year of work experience after the management course, counted to 1 July 2025', test: { kind: 'since', field: 'joined', min: 1 }, need: 'at least 1 completed year' },
      { id: 'test', text: 'have secured more than 50% marks in the selection test', test: { kind: 'num', field: 'test', min: 50, minStrict: true }, need: 'more than 50%' },
      { id: 'bond', text: 'agree to sign a service bond of 3 years', test: { kind: 'flag', field: 'bond' }, need: 'agrees to the bond' }
    ],
    exceptions: [
      { replaces: 'grad', refer: 0, text: 'condition (ii), but has at least 70% marks in the management course', tests: [{ kind: 'num', field: 'mba', min: 70 }], need: 'management course at least 70%' },
      {
        replaces: 'test',
        refer: 1,
        text: 'condition (v), but has secured at least 45% marks in the selection test and has at least 2 years of work experience after the management course',
        tests: [
          { kind: 'num', field: 'test', min: 45 },
          { kind: 'since', field: 'joined', min: 2 }
        ],
        need: 'selection test at least 45% and at least 2 completed years of work'
      }
    ],
    fields: {
      dob: { label: 'Age', show: born },
      grad: { label: 'Graduation', show: pct, word: 'graduat' },
      mba: { label: 'Management course', show: pct },
      joined: { label: 'Work experience', show: since, word: 'since' },
      test: { label: 'Selection test', show: pct, word: 'selection test' },
      bond: { label: 'Service bond', show: flag('has agreed', 'has not agreed'), word: 'bond' }
    }
  },
  lecturers: {
    intro: 'A university is recruiting Assistant Professors. A candidate must',
    asOn: '2024-09-01',
    authorities: ['Dean of Faculty', 'Vice-Chancellor'],
    conditions: [
      { id: 'age', text: 'be not more than 40 years old on 1 September 2024 (age in completed years)', test: { kind: 'age', max: 40 }, need: 'not more than 40' },
      { id: 'pg', text: "hold a master's degree with at least 55% marks", test: { kind: 'num', field: 'pg', min: 55 }, need: 'at least 55%' },
      { id: 'net', text: 'have cleared the National Eligibility Test (NET)', test: { kind: 'flag', field: 'net' }, need: 'cleared NET' },
      { id: 'teach', text: 'have at least 3 years of teaching experience, counted to 1 September 2024', test: { kind: 'since', field: 'taught', min: 3 }, need: 'at least 3 completed years' },
      { id: 'papers', text: 'have published at least 2 research papers', test: { kind: 'num', field: 'papers', min: 2 }, need: 'at least 2' }
    ],
    exceptions: [
      { replaces: 'net', refer: 0, text: 'condition (iii), but holds a PhD', tests: [{ kind: 'flag', field: 'phd' }], need: 'a PhD' },
      { replaces: 'teach', refer: 1, text: 'condition (iv), but has published at least 5 research papers', tests: [{ kind: 'num', field: 'papers', min: 5 }], need: 'at least 5 papers' }
    ],
    fields: {
      dob: { label: 'Age', show: born },
      pg: { label: "Master's degree", show: pct, word: "master's" },
      net: { label: 'NET', show: flag('cleared the NET', 'has not cleared the NET'), word: 'NET' },
      phd: { label: 'PhD', show: flag('PhD', 'no PhD'), word: 'PhD' },
      taught: { label: 'Teaching experience', show: since, word: 'teaching' },
      papers: { label: 'Research papers', show: (v) => `${v} research papers`, word: 'papers' }
    }
  },
  security: {
    intro: 'A port trust is recruiting Security Officers. A candidate must',
    asOn: '2025-03-01',
    authorities: ['Chief Security Officer', 'General Manager (Administration)'],
    conditions: [
      { id: 'age', text: 'be at least 25 and not more than 35 years old on 1 March 2025 (age in completed years)', test: { kind: 'age', min: 25, max: 35 }, need: '25 to 35' },
      { id: 'svc', text: 'have served for at least 5 years in the armed forces or the police', test: { kind: 'num', field: 'svc', min: 5 }, need: 'at least 5 years' },
      { id: 'height', text: 'be at least 165 cm tall', test: { kind: 'num', field: 'height', min: 165 }, need: 'at least 165 cm' },
      { id: 'grad', text: 'be a graduate', test: { kind: 'flag', field: 'grad' }, need: 'a graduate' },
      { id: 'phys', text: 'have secured at least 60% marks in the physical test', test: { kind: 'num', field: 'phys', min: 60 }, need: 'at least 60%' }
    ],
    exceptions: [
      { replaces: 'grad', refer: 0, text: 'condition (iv), but has passed Class XII and has served for at least 8 years', tests: [{ kind: 'flag', field: 'xii' }, { kind: 'num', field: 'svc', min: 8 }], need: 'Class XII and at least 8 years of service' },
      {
        replaces: 'age',
        refer: 1,
        text: 'condition (i), but is more than 35 and not more than 40 years old on that date and has served for at least 10 years',
        tests: [
          { kind: 'age', min: 35, minStrict: true, max: 40 },
          { kind: 'num', field: 'svc', min: 10 }
        ],
        need: 'age above 35 up to 40 and at least 10 years of service'
      }
    ],
    fields: {
      dob: { label: 'Age', show: born },
      svc: { label: 'Service', show: yrs, word: 'served' },
      height: { label: 'Height', show: (v) => `${v} cm`, word: 'cm' },
      grad: { label: 'Graduate', show: flag('yes', 'no'), word: 'graduat' },
      xii: { label: 'Class XII', show: flag('Class XII', 'not passed Class XII'), word: 'XII' },
      phys: { label: 'Physical test', show: pct, word: 'physical' }
    }
  }
};

const Q = (n, policy, facts, text, outcome, note) => ({ id: `eligibility-tests-q-${String(n).padStart(3, '0')}`, policy, facts, text, outcome, note });

export const QUESTIONS = [
  /* ---------------- easy: the Sales Officer set, then three single cases ---------------- */
  Q(
    1,
    'sales',
    { dob: '2000-03-12', grad: 64, test: 52, travel: true },
    'Ananya Iyer was born on 12 March 2000. She graduated with 64% marks and scored 52% in the selection test. She is willing to work in any district of the state.',
    'selected',
    'Every condition is met, so the exceptions never come into play.'
  ),
  Q(
    2,
    'sales',
    { dob: '1999-09-05', grad: 47, pg: 58, test: 45, travel: true },
    'Bharat Solanki was born on 5 September 1999. He graduated with 47% marks and then completed a postgraduate degree with 58% marks. He scored 45% in the selection test and is willing to work in any district of the state.',
    'refer0',
    'A graduation score of 47% fails condition (ii), but that is the one condition exception (a) can replace.'
  ),
  Q(
    3,
    'sales',
    { dob: '1998-01-20', grad: 55, test: 36, salesExp: 3, travel: true },
    'Charu Malhotra, born on 20 January 1998, graduated with 55% marks. She scored 36% in the selection test and has 3 years of experience in sales. She is willing to work in any district of the state.',
    'refer1',
    'The selection test is failed, and exception (b) replaces exactly that condition.'
  ),
  Q(
    4,
    'sales',
    { dob: '2001-11-18', grad: 60, test: 48 },
    'Deepak Rawat was born on 18 November 2001. He graduated with 60% marks and scored 48% in the selection test.',
    'inadequate',
    'Nothing is said about working in any district: a missing fact is not a failed condition.'
  ),
  Q(
    5,
    'library',
    { dob: '1998-08-02', xii: 61, cert: true },
    'Esha Pillai was born on 2 August 1998. She passed Class XII with 61% marks and holds a certificate in library science.',
    'selected',
    'Her 26th birthday falls one day after 1 August 2024, so on that date she is still 25.'
  ),
  Q(
    6,
    'engineers',
    { eng: 66, test: 43 },
    'Farhan Qureshi has an engineering degree with 66% marks. He scored 43% in the written test.',
    'not',
    'His experience is not given, but the written test is failed and has no exception, so the case is decided anyway.'
  ),
  Q(
    7,
    'scholarship',
    { final: 75, income: 5.4, att: 88, medal: true },
    'Gauri Deshmukh scored 75% in the final examination. Her family income is ₹5.4 lakh a year and her attendance is 88%. She won a silver medal at a state-level sports meet.',
    'refer0',
    '75% is not more than 75%, so condition (i) fails; the medal is exactly what exception (a) asks for.'
  ),

  /* ---------------- medium: the Probationary Officer set, then two single cases ---------------- */
  Q(
    8,
    'bankPO',
    { dob: '1996-03-03', grad: 58, pg: 68, bexp: 3, test: 52, iv: 47 },
    'Harish Kulkarni was born on 3 March 1996. He graduated with 58% marks and has a postgraduate degree in commerce with 68% marks. He has worked in a bank for 3 years. He scored 52% in the written test and 47% in the interview.',
    'refer0',
    'Graduation is the only failed condition, and his postgraduate marks clear the 65% the exception asks for.'
  ),
  Q(
    9,
    'bankPO',
    { dob: '1993-10-02', grad: 71, bexp: 4, test: 49, iv: 44 },
    'Indira Bose was born on 2 October 1993. She graduated with 71% marks and has 4 years of work experience in a bank. She scored 49% in the written test and 44% in the interview.',
    'selected',
    '2024 − 1993 = 31, but her birthday is 2 October: on 1 October 2024 she is 30, still within the limit.'
  ),
  Q(
    10,
    'bankPO',
    { dob: '1997-12-11', grad: 66, bexp: 2, test: 42, iv: 63 },
    'Jatin Arora was born on 11 December 1997. He graduated with 66% marks and has worked in a bank for 2 years. He scored 42% in the written test and 63% in the interview.',
    'refer1',
    'The written test (42%) fails condition (iv), and exception (b) needs at least 40% there and 60% in the interview: both hold.'
  ),
  Q(
    11,
    'bankPO',
    { dob: '1999-05-07', grad: 55, pg: 61, bexp: 3, test: 50, iv: 52 },
    'Kavya Menon was born on 7 May 1999. She graduated with 55% marks and has a postgraduate degree in economics with 61% marks. She has 3 years of work experience in a bank and scored 50% in the written test and 52% in the interview.',
    'not',
    'Graduation fails and the exception needs 65% in the postgraduate degree; 61% falls short, so nothing rescues her.'
  ),
  Q(
    12,
    'bankPO',
    { dob: '1995-01-25', grad: 62, test: 44, iv: 66 },
    'Lokesh Yadav was born on 25 January 1995. He graduated with 62% marks, scored 44% in the written test and 66% in the interview.',
    'inadequate',
    'Exception (b) would cover his written test, but an exception needs every other condition met, and his bank experience is not given.'
  ),
  Q(
    13,
    'ngo',
    { dob: '1994-02-15', msw: false, soc: true, fieldExp: 4, marathi: false },
    "Meera Joshi was born on 15 February 1994. She does not have a master's degree in social work but holds a master's degree in sociology. She has 4 years of field experience. She does not speak Marathi.",
    'not',
    'Two conditions fail. Exception (a) would cover the degree, but only for a candidate who meets every other condition, and Marathi has no exception.'
  ),
  Q(
    14,
    'teachers',
    { dob: '1987-04-20', bed: true, grad: 57, texp: 9 },
    'Nikhil Sharma was born on 20 April 1987. He holds a B.Ed. degree, graduated with 57% marks and has 9 years of teaching experience.',
    'refer1',
    'On 1 June 2024 he is 37: too old for condition (i), but within the 35-to-40 band of exception (a), with 9 years of teaching.'
  ),

  /* ---------------- complex: the Management Trainee set, then two single cases ---------------- */
  Q(
    15,
    'trainees',
    { dob: '1997-07-09', grad: 57, mba: 72, joined: '2023-08-01', test: 56, bond: true },
    'Omkar Patil was born on 9 July 1997. He graduated with 57% marks and completed a management degree with 72% marks. He has been working since 1 August 2023, after the course. He scored 56% in the selection test and has agreed to sign the service bond.',
    'refer0',
    'He is 27 on 1 July 2025 and has 1 completed year of work. Only graduation fails, and his 72% in management meets exception (a).'
  ),
  Q(
    16,
    'trainees',
    { dob: '1997-06-30', grad: 64, mba: 61, joined: '2023-06-01', test: 48, bond: true },
    'Pooja Reddy was born on 30 June 1997. She graduated with 64% marks and has a management diploma with 61% marks. She has been working since 1 June 2023, after the course. She scored 48% in the selection test and has agreed to sign the service bond.',
    'refer1',
    'She turned 28 the day before 1 July 2025, still within the limit. 48% fails condition (v), but she has at least 45% and 2 completed years of work.'
  ),
  Q(
    17,
    'trainees',
    { dob: '1999-03-15', grad: 62, mba: 58, joined: '2024-03-01', test: 50, bond: true },
    'Rahul Verma was born on 15 March 1999. He graduated with 62% marks and has a management degree with 58% marks. He has been working since 1 March 2024, after the course. He scored 50% in the selection test and has agreed to sign the service bond.',
    'not',
    '50% is not more than 50%, so condition (v) fails. Exception (b) needs 2 completed years of work, and he has only 1.'
  ),
  Q(
    18,
    'trainees',
    { dob: '2003-07-01', grad: 68, mba: 66, joined: '2024-06-02', test: 61, bond: true },
    'Sana Khan was born on 1 July 2003. She graduated with 68% marks and has a management degree with 66% marks. She has been working since 2 June 2024, after the course. She scored 61% in the selection test and has agreed to sign the service bond.',
    'selected',
    'She turns 22 exactly on 1 July 2025, and "at least 22" includes 22. Her first year of work was completed on 2 June 2025.'
  ),
  Q(
    19,
    'trainees',
    { dob: '1996-08-12', grad: 59, joined: '2024-01-01', test: 53, bond: true },
    'Tarun Gill was born on 12 August 1996. He graduated with 59% marks and has completed a postgraduate diploma in management. He has been working since 1 January 2024, after the course. He scored 53% in the selection test and has agreed to sign the service bond.',
    'inadequate',
    'Graduation fails. Whether exception (a) applies, and whether he meets condition (iii) at all, depends on his management marks, which are not given.'
  ),
  Q(
    20,
    'lecturers',
    { dob: '1983-09-03', pg: 58, net: false, phd: true, taught: '2021-09-15', papers: 6 },
    'Uma Krishnan was born on 3 September 1983. She has a master\'s degree with 58% marks. She has not cleared the NET but holds a PhD. She has been teaching since 15 September 2021 and has published 6 research papers.',
    'not',
    'She is 40 on 1 September 2024 (her birthday is two days later), but two conditions fail: NET and 3 years of teaching (she has 2 completed years). Each exception alone would rescue one, but an exception needs every other condition met.'
  ),
  Q(
    21,
    'security',
    { dob: '1989-02-28', svc: 11, height: 170, grad: true },
    'Vikram Singh was born on 28 February 1989. He has served in the army for 11 years. He is 170 cm tall and is a graduate.',
    'inadequate',
    'At 36 he fails condition (i), and exception (b) fits (above 35, not above 40, 11 years of service), but his physical test marks are not given.'
  )
];
