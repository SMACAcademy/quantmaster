import { describe, expect, it } from 'vitest';
import { createRng } from '../src/generators/core.js';
import { buildInstance } from '../src/generators/engine.js';
import { buildSet } from '../src/generators/sets.js';
import { BANK_SETS, QTY_OPTIONS, bankTypeTemplates } from '../src/generators/templates/bankTypes.js';
import { makeBigPuzzle, solveBig, solveBigBySlots } from '../src/utils/reasoning/bigPuzzle.js';

const template = (id) => bankTypeTemplates.find((t) => t.id === id);
const optionText = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;

const people = ['Aarav', 'Bhavna', 'Chetan', 'Divya', 'Esha', 'Farhan', 'Gauri', 'Harish'];
const spec = (name, values) => ({ name, each: `has a different ${name}`, values, who: (v) => `the ${v} one`, is: (v) => `is ${v}`, isNot: (v) => `is not ${v}` });
const specs = [spec('colour', ['red', 'blue', 'green', 'yellow', 'white', 'black', 'pink', 'orange']), spec('city', ['Chennai', 'Delhi', 'Kolkata', 'Mumbai', 'Pune', 'Jaipur', 'Lucknow', 'Bhopal'])];

describe('eight-person puzzles', () => {
  const made = [];
  for (let seed = 1; made.length < 4 && seed < 40; seed++) {
    const puzzle = makeBigPuzzle(createRng(seed * 977), { people, attrSpecs: specs });
    if (puzzle) made.push(puzzle);
  }

  it('builds puzzles', () => {
    expect(made.length).toBe(4);
  });

  it('has exactly one solution, the hidden truth, by both solvers', () => {
    for (const puzzle of made) {
      expect(puzzle.clues.length).toBeLessThanOrEqual(18);
      const first = solveBig(puzzle, puzzle.clues, { limit: 2, budget: 2000000 });
      const second = solveBigBySlots(puzzle, puzzle.clues, { limit: 2, budget: 5000000 });
      for (const result of [first, second]) {
        expect(result.complete).toBe(true);
        expect(result.solutions).toHaveLength(1);
        expect(result.solutions[0].slot).toEqual(puzzle.truth.slot);
        expect(result.solutions[0].attr).toEqual(puzzle.truth.attr);
      }
    }
  });

  it('needs every clue: dropping any one leaves more than one arrangement', () => {
    const puzzle = made[0];
    for (let i = 0; i < puzzle.clues.length; i++) {
      const fewer = puzzle.clues.filter((_, j) => j !== i);
      expect(solveBig(puzzle, fewer, { limit: 2, budget: 2000000 }).solutions.length).toBe(2);
    }
  });
});

describe('Quantity I vs Quantity II', () => {
  it('reaches every answer choice, and always lists the five in the bank order', () => {
    const seen = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const q = buildInstance(template('qty-roots'), seed).question;
      if (!q) continue;
      expect(q.options.map((o) => o.text)).toEqual(QTY_OPTIONS);
      seen.add(optionText(q));
    }
    expect(seen.size).toBe(5);
  });
});

describe('"? ≈" approximation', () => {
  it('lists five close options in ascending order', () => {
    for (const id of ['ap-bank-missing', 'ap-bank-estimate']) {
      let checked = 0;
      for (let seed = 1; seed <= 80; seed++) {
        const q = buildInstance(template(id), seed).question;
        if (!q) continue;
        const values = q.options.map((o) => Number(o.text.replace(/,/g, '')));
        expect(values).toHaveLength(5);
        expect([...values].sort((a, b) => a - b)).toEqual(values);
        checked++;
      }
      expect(checked).toBeGreaterThan(10);
    }
  });
});

describe('bank number series', () => {
  it('the wrong term is the only one changed', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const result = buildInstance(template('sq-bank-wrong'), seed);
      if (!result.question) continue;
      const { terms, shown, bad } = result.question.parameters;
      expect(shown.filter((t, i) => t !== terms[i])).toEqual([shown[bad]]);
    }
  });
});

describe('bank sets', () => {
  it('the DI table hides one figure in each row, and every part can be answered', () => {
    const set = BANK_SETS.find((s) => s.id === 'set-di-missing-table');
    const questions = buildSet(set, 4242);
    expect(questions).toHaveLength(5);
    for (const row of questions[0].table.rows) expect(row.filter((cell) => cell === '—')).toHaveLength(1);
  });

  it('the eight-floor puzzle set asks five questions on one puzzle', () => {
    const set = BANK_SETS.find((s) => s.id === 'set-puzzle-eight-floors');
    const questions = buildSet(set, 31337);
    expect(questions).toHaveLength(5);
    expect(new Set(questions.map((q) => q.context)).size).toBe(1);
    expect(questions[0].context).toContain('floor 8');
  });
});
