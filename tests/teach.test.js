/** Teacher mode: paper links, score codes, and ranking a batch exactly as the mock engine marks it. */

import { describe, expect, it } from 'vitest';
import { MOCK_PATTERNS, getPattern } from '../src/mock/patterns.js';
import { analyseAttempt, finishAttempt, setResponse, startAttempt } from '../src/mock/mockEngine.js';
import { buildPaper } from '../src/mock/startMock.js';
import { createRng } from '../src/generators/core.js';
import {
  decodePaper,
  decodeScore,
  encodePaper,
  encodeScore,
  findScoreCodes,
  paperFingerprint,
  paperId,
  paperIds
} from '../src/teach/codes.js';
import {
  addResults,
  batchCsv,
  forgetTeacherPaper,
  keepTeacherPaper,
  markTaken,
  openPaper,
  paperFromItems,
  patternFromPaper,
  rankBatch,
  scoreStatuses,
  takenPaper,
  teacherPaper
} from '../src/teach/batch.js';
import { topicTestPattern } from '../src/views/TeachView.js';

const rightResponse = (q) => {
  if (q.type === 'numerical_input') return String(q.answer.value);
  if (q.parts) return Object.fromEntries(q.parts.map((part, i) => [i, part.answer]));
  return q.type === 'multiple_choice' ? q.correctAnswer : q.correctAnswer[0];
};
const wrongResponse = (q) => {
  if (q.type === 'numerical_input') return String(Number(q.answer.value) + 1000);
  // One part wrong and the rest right still scores nothing.
  if (q.parts) return { ...rightResponse(q), 0: q.parts[0].options.find((o) => o !== q.parts[0].answer) };
  return q.options.find((o) => !q.correctAnswer.includes(o.id)).id;
};

async function madePaper(patternId, title = '') {
  const pattern = getPattern(patternId);
  const items = buildPaper(pattern);
  const paper = paperFromItems(pattern, items, title);
  return { pattern, items, paper, code: await encodePaper(paper) };
}

describe('paper codes', () => {
  it('carry every exam paper whole: the same questions, clock, marking and sections', async () => {
    for (const base of MOCK_PATTERNS) {
      const { pattern, items, code } = await madePaper(base.id, 'Batch A');
      const opened = await openPaper(code);
      expect(opened, base.id).not.toBeNull();
      expect(opened.missing, base.id).toEqual([]);
      expect(opened.items.map((i) => i.question.id), base.id).toEqual(items.map((i) => i.question.id));
      expect(opened.items.map((i) => JSON.stringify(i.question)), base.id).toEqual(items.map((i) => JSON.stringify(i.question)));
      expect(opened.items.map((i) => i.section)).toEqual(items.map((i) => i.section));
      expect(opened.pattern.minutes).toBe(pattern.minutes);
      expect(opened.pattern.marks).toEqual(pattern.marks);
      expect(Boolean(opened.pattern.lockedSections)).toBe(Boolean(pattern.lockedSections));
      expect(opened.pattern.name).toBe('Batch A');
      // A link of this length goes through WhatsApp and SMS apps comfortably.
      expect(code.length, base.id).toBeLessThan(2600);
    }
  }, 60_000);

  it('refuse a link cut short or changed', async () => {
    const { code } = await madePaper('ssc-cgl');
    expect(await decodePaper(code.slice(0, -12))).toBeNull();
    expect(await decodePaper(`x${code}`)).toBeNull();
    expect(await decodePaper('hello')).toBeNull();
    expect(await decodePaper('')).toBeNull();
  });

  it('give each paper its own id, and the same paper the same id', async () => {
    const { paper } = await madePaper('campus');
    const again = await decodePaper(await encodePaper(paper));
    expect(paperFingerprint(again)).toBe(paperFingerprint(paper));
    const changed = { ...paper, sections: paper.sections.map((s, i) => (i ? s : { ...s, ids: s.ids.slice().reverse() })) };
    expect(paperFingerprint(changed)).not.toBe(paperFingerprint(paper));
    expect(paperFingerprint({ ...paper, minutes: paper.minutes + 1 })).not.toBe(paperFingerprint(paper));
    expect(paperId(paperFingerprint(paper))).toMatch(/^P-[0-9A-HJKMNP-TV-Z]{7}$/);
  });

  it('can be a test on topics the teacher chooses', async () => {
    const pattern = topicTestPattern({ topicIds: ['percentages', 'trains'], count: 12, minutes: 15, wrong: -0.25 });
    const items = buildPaper(pattern);
    expect(items).toHaveLength(12);
    expect(new Set(items.map((i) => i.question.topicId))).toEqual(new Set(['percentages', 'trains']));
    const opened = await openPaper(await encodePaper(paperFromItems(pattern, items)));
    expect(opened.items).toHaveLength(12);
    expect(opened.pattern.name).toBe('Test: Percentages, Trains');
  });
});

describe('score codes', () => {
  const result = { fingerprint: 0xdeadbeef, name: 'Kavya R', usedSeconds: 1234, statuses: ['correct', 'wrong', 'unanswered', 'correct', 'correct'] };

  it('read back exactly, for long papers and names in any script', () => {
    expect(decodeScore(encodeScore(result))).toMatchObject(result);
    const long = { fingerprint: 7, name: 'முத்து செல்வி', usedSeconds: 7200, statuses: Array.from({ length: 100 }, (_, i) => ['correct', 'wrong', 'unanswered'][i % 3]) };
    const code = encodeScore(long);
    expect(decodeScore(code)).toMatchObject(long);
    expect(code.length).toBeLessThan(150);
  });

  it('are short for a usual paper', () => {
    const code = encodeScore({ ...result, statuses: Array(35).fill('correct') });
    expect(code).toMatch(/^QM(-[0-9A-HJKMNP-TV-Z]{1,5})+$/);
    expect(code.length).toBeLessThan(60);
  });

  it('cut a very long name without breaking a character', () => {
    const decoded = decodeScore(encodeScore({ ...result, name: 'அ'.repeat(30) }));
    expect(decoded.name).toBe('அ'.repeat(13));
  });

  it('forgive lower case, missing dashes and O for 0, but refuse a changed or lost character', () => {
    const code = encodeScore(result);
    expect(decodeScore(code.toLowerCase())?.name).toBe('Kavya R');
    expect(decodeScore(code.replace(/-/g, ''))?.name).toBe('Kavya R');
    expect(decodeScore(code.replace(/0/g, 'O'))?.name).toBe('Kavya R');
    const body = code.slice(3);
    for (let i = 0; i < body.length; i++) {
      if (body[i] === '-') continue;
      const swapped = body[i] === 'A' ? 'B' : 'A';
      expect(decodeScore(`QM-${body.slice(0, i)}${swapped}${body.slice(i + 1)}`), `changed at ${i}`).toBeNull();
      expect(decodeScore(`QM-${body.slice(0, i)}${body.slice(i + 1)}`), `lost at ${i}`).toBeNull();
    }
  });

  it('are picked out of a pasted chat, even two in a row or wrapped across lines', () => {
    const a = encodeScore(result);
    const b = encodeScore({ ...result, name: 'Ravi' });
    const c = encodeScore({ ...result, name: 'Sara' });
    const wrapped = c.replace(/-(?=[^-]*$)/, '\n');
    const broken = a.slice(0, 10) + a.slice(11);
    const chat = `[10:02] Kavya: done sir ${a}\n[10:03] Ravi: ${b} thank you\n${b}\n[10:05] Sara: ${wrapped}\nok\n[10:06] Mani: ${broken}`;
    const { codes, broken: bad } = findScoreCodes(chat);
    expect(codes.map((x) => x.name)).toEqual(['Kavya R', 'Ravi', 'Ravi', 'Sara']);
    expect(bad).toHaveLength(1);
  });
});

describe('ranking a batch', () => {
  /** A simulated student: answers right with chance `skill`, wrong otherwise, some left blank. */
  function sitPaper(pattern, items, skill, seed) {
    const rng = createRng(seed);
    const attempt = startAttempt(pattern, items, 0);
    for (const { question } of items) {
      const roll = rng.next();
      if (roll < 0.15) continue;
      setResponse(attempt, question.id, roll < 0.15 + skill * 0.85 ? rightResponse(question) : wrongResponse(question));
    }
    finishAttempt(attempt, 60_000 * (5 + (seed % 7)));
    return analyseAttempt(pattern, attempt);
  }

  it('marks every student exactly as their own result page did, under every exam’s rules', async () => {
    for (const base of MOCK_PATTERNS) {
      const { code } = await madePaper(base.id);
      const { pattern, items } = await openPaper(code);
      for (let seed = 1; seed <= 4; seed++) {
        const analysis = sitPaper(pattern, items, seed / 5, seed * 7919);
        const decoded = decodeScore(
          encodeScore({ fingerprint: pattern.batch.fingerprint, name: `S${seed}`, usedSeconds: analysis.usedMs / 1000, statuses: analysis.rows.map((r) => r.status) })
        );
        const scored = scoreStatuses(pattern, items, decoded.statuses);
        expect(scored.score, `${base.id} seed ${seed}`).toBe(analysis.score);
        expect(scored.correct).toBe(analysis.correct);
        expect(scored.wrong).toBe(analysis.wrong);
        expect(scored.sections.map((s) => s.score)).toEqual(analysis.sections.map((s) => s.score));
      }
    }
  }, 60_000);

  it('ranks by score, then time, sharing a rank on a tie, and shows the hardest questions', async () => {
    const { pattern, items } = await openPaper((await madePaper('campus')).code);
    const n = items.length;
    const statuses = (right) => Array.from({ length: n }, (_, i) => (i < right ? 'c' : i < right + 2 ? 'w' : 'u')).join('');
    const results = [
      { code: 'a', name: 'Asha', usedSeconds: 900, statuses: statuses(10) },
      { code: 'b', name: 'Bala', usedSeconds: 600, statuses: statuses(14) },
      { code: 'c', name: 'Chitra', usedSeconds: 800, statuses: statuses(10) },
      { code: 'd', name: 'Dev', usedSeconds: 900, statuses: statuses(10) },
      { code: 'e', name: 'dev', usedSeconds: 1000, statuses: statuses(3) }
    ];
    const ranked = rankBatch(pattern, items, results);
    expect(ranked.students.map((s) => [s.name, s.rank])).toEqual([
      ['Bala', 1],
      ['Chitra', 2],
      ['Asha', 3],
      ['Dev', 3],
      ['dev', 5]
    ]);
    expect(ranked.students.find((s) => s.name === 'Dev').sameName).toBe(true);
    expect(ranked.students.find((s) => s.name === 'Asha').sameName).toBe(false);
    expect(ranked.questions[0].rightShare).toBe(1);
    expect(ranked.questions[n - 1].unanswered).toBe(5);
    expect(ranked.median).toBe(ranked.students[2].score);
    const csv = batchCsv(pattern, ranked).trim().split('\n');
    expect(csv).toHaveLength(6);
    expect(csv[1].startsWith('1,Bala,')).toBe(true);
  });
});

describe('what each device keeps', () => {
  it('adds a batch’s codes once, and keeps out codes for other papers', async () => {
    const { pattern, items, code } = await (async () => {
      const made = await madePaper('ssc-cgl');
      return { ...(await openPaper(made.code)), code: made.code };
    })();
    const fp = pattern.batch.fingerprint;
    keepTeacherPaper({ code, fingerprint: fp, title: '', name: pattern.name, count: items.length, minutes: pattern.minutes });
    const mine = decodeScore(encodeScore({ fingerprint: fp, name: 'Asha', usedSeconds: 60, statuses: Array(items.length).fill('correct') }));
    const other = decodeScore(encodeScore({ fingerprint: fp + 1, name: 'Bala', usedSeconds: 60, statuses: Array(items.length).fill('correct') }));
    const short = decodeScore(encodeScore({ fingerprint: fp, name: 'Chitra', usedSeconds: 60, statuses: ['correct'] }));
    const first = addResults(fp, [mine, other, short]);
    expect([first.added.length, first.otherPaper.length, first.wrongLength.length]).toEqual([1, 1, 1]);
    expect(addResults(fp, [mine]).repeated).toHaveLength(1);
    expect(teacherPaper(fp).results).toHaveLength(1);
    expect(rankBatch(pattern, items, teacherPaper(fp).results).students[0].correct).toBe(items.length);
    forgetTeacherPaper(fp);
    expect(teacherPaper(fp)).toBeNull();
  });

  it('remembers only the first score code a student got for a paper', () => {
    markTaken(42, { code: 'QM-FIRST', name: 'Asha', score: 10, maxScore: 20 });
    markTaken(42, { code: 'QM-SECOND', name: 'Asha', score: 20, maxScore: 20 });
    expect(takenPaper(42).code).toBe('QM-FIRST');
    expect(takenPaper(43)).toBeNull();
  });
});

describe('a batch paper keeps the pattern it was made with', () => {
  it('even when the paper ids would fit no exam pattern', async () => {
    const { paper } = await madePaper('tcs-nqt');
    const pattern = patternFromPaper(paper);
    expect(pattern.id).toBe(`batch-${paperId(paperFingerprint(paper))}`);
    expect(pattern.blueprint.map((s) => s.count).reduce((a, b) => a + b, 0)).toBe(paperIds(paper).length);
    expect(pattern.blueprint.every((s) => s.minutes > 0)).toBe(true);
  });
});
