/**
 * The hand-written three-statement data sufficiency questions, as models the
 * code can solve (src/utils/reasoning/threeStatements.js).
 *
 * Each entry has
 *   id        the question
 *   set       the option set it prints (OPTION_SETS), in that order
 *   texts     phrases that must appear, in this order, in the context and question,
 *             so the printed statements are the ones modelled
 *   problem   () => { worlds, statements, ask }: every case the set-up allows, the
 *             three statements as tests, and the asked value. Quant problems take
 *             a scale (1 or 2) and are solved on two ranges of values, which must
 *             agree, so no statement looks sufficient only because a range ran out.
 *
 * Arrangement questions are written as seating clues and read by both clue
 * readers (step tables and geometry).
 */

import { permutations, product, range } from '../../src/utils/reasoning/threeStatements.js';
import { arrangementAskText, arrangementClueText } from '../../src/utils/reasoning/sufficiency.js';
import { arrangementProblem } from '../../src/generators/templates/threeStatementDS.js';

const rds = (n) => `reasoning-data-sufficiency-q-${String(n).padStart(3, '0')}`;
const dsq = (n) => `data-sufficiency-q-${String(n).padStart(3, '0')}`;

const pos = (p, k) => ({ t: 'pos', p, k, from: 'left' });
const side = (p, q, s, k = 1) => ({ t: 'side', p, q, side: s, k });

/** An arrangement question: its clues, read both ways. */
function arrangement(id, set, setting, people, ask, statements) {
  const problem = { setting, layout: setting === 'circle' ? 'circle' : 'row', people, ask, base: [], statements };
  return {
    id,
    set,
    texts: [arrangementAskText(problem), ...statements.flat().map((c) => arrangementClueText(problem, c))],
    problem: () => arrangementProblem(problem),
    problemGeometric: () => arrangementProblem(problem, true)
  };
}

/* ------------------------------ helpers for the other models ------------------------------ */

const COMPASS = { north: [0, 1], east: [1, 0], south: [0, -1], west: [-1, 0] };
const DIRS = ['north', 'east', 'south', 'west'];
/** The eight-point direction of (x, y) from the origin, or 'the same place'. */
function dir8(x, y) {
  if (!x && !y) return 'the same place';
  const ns = y > 0 ? 'north' : y < 0 ? 'south' : '';
  const ew = x > 0 ? 'east' : x < 0 ? 'west' : '';
  return ns && ew ? `${ns}-${ew}` : ns || ew;
}

/** A family of four: a father, a mother and two children, whose genders are open. */
function familyWorlds(people) {
  const out = [];
  for (const f of people)
    for (const m of people) {
      if (m === f) continue;
      const kids = people.filter((p) => p !== f && p !== m);
      for (const g0 of ['M', 'F']) for (const g1 of ['M', 'F']) out.push({ f, m, kids, gender: { [f]: 'M', [m]: 'F', [kids[0]]: g0, [kids[1]]: g1 } });
    }
  return out;
}
function relationIn(w, x, y) {
  const parent = (p) => p === w.f || p === w.m;
  const male = w.gender[x] === 'M';
  if (parent(x) && parent(y)) return male ? 'husband' : 'wife';
  if (parent(x)) return male ? 'father' : 'mother';
  if (parent(y)) return male ? 'son' : 'daughter';
  return male ? 'brother' : 'sister';
}

/* ------------------------------ reasoning ------------------------------ */

export const RDS3 = [
  arrangement(rds(22), 'pairs', 'floors', ['Anil', 'Bela', 'Chirag', 'Dhruv', 'Ekta'], { q: 'at', seat: 4 }, [[side(4, 2, 'right', 2)], [pos(2, 3)], [pos(1, 1)]]),
  {
    id: rds(23),
    set: 'singles',
    texts: ['Farah, Gautam, Hema, Irfan and Jaya', 'Who scored the highest marks?', 'Farah scored more than Gautam and more than Hema', 'Only Jaya scored more than Irfan', 'Hema scored the lowest marks'],
    problem: () => {
      const names = ['Farah', 'Gautam', 'Hema', 'Irfan', 'Jaya'];
      const at = (order, name) => order.indexOf(name); // 0 = highest
      return {
        worlds: permutations(names),
        statements: [
          (o) => at(o, 'Farah') < at(o, 'Gautam') && at(o, 'Farah') < at(o, 'Hema'),
          (o) => at(o, 'Irfan') === 1 && at(o, 'Jaya') === 0,
          (o) => at(o, 'Hema') === 4
        ],
        ask: (o) => o[0]
      };
    }
  },
  {
    id: rds(24),
    set: 'pairs',
    texts: ['In which direction is village R from village P?', 'Village Q is 4 km from village P.', 'Village R is 4 km to the east of village Q.', 'Village Q is to the north of village P.'],
    problem: () => ({
      worlds: product({ qd: DIRS, qn: range(1, 6), rd: DIRS, rn: range(1, 6) }),
      statements: [(w) => w.qn === 4, (w) => w.rd === 'east' && w.rn === 4, (w) => w.qd === 'north'],
      ask: (w) => dir8(COMPASS[w.qd][0] * w.qn + COMPASS[w.rd][0] * w.rn, COMPASS[w.qd][1] * w.qn + COMPASS[w.rd][1] * w.rn)
    })
  },
  {
    id: rds(25),
    set: 'mixed',
    texts: ['On which day did Kavya visit the museum?', 'Kavya visited the museum after Wednesday.', 'Kavya did not visit it on a Saturday or a Sunday.', 'Ravi visited the museum on Wednesday or Thursday, exactly one day before Kavya.'],
    problem: () => ({
      // Days of one week, Monday = 0 ... Sunday = 6, for Kavya and her brother Ravi.
      worlds: product({ k: range(0, 6), r: range(0, 6) }),
      statements: [(w) => w.k > 2, (w) => w.k < 5, (w) => w.r === w.k - 1 && (w.r === 2 || w.r === 3)],
      ask: (w) => w.k
    })
  },
  arrangement(rds(26), 'mixed', 'row', ['Ojas', 'Pari', 'Qadir', 'Rhea', 'Sahil'], { q: 'at', seat: 2 }, [
    [{ t: 'adj', p: 1, q: 3 }, pos(2, 1)],
    [side(1, 2, 'right', 2), { t: 'notAdj', p: 0, q: 4 }],
    [{ t: 'adj', p: 0, q: 1 }, side(1, 4, 'left', 2)]
  ]),
  {
    id: rds(27),
    set: 'pairs',
    texts: ['What is the code for ‘rain’', '‘heavy rain today’ is written as ‘mo ki la’', '‘heavy rain is’ is written as ‘ki la zu’', '‘rain is welcome’ is written as ‘zu pe ki’'],
    problem: () => {
      const words = ['heavy', 'rain', 'today', 'is', 'welcome'];
      const sentence = (ws, codes) => (m) => [...ws.map((w) => m[words.indexOf(w)])].sort().join() === [...codes].sort().join();
      return {
        // Every way of giving the five words the five codes.
        worlds: permutations(['mo', 'ki', 'la', 'zu', 'pe']),
        statements: [
          sentence(['heavy', 'rain', 'today'], ['mo', 'ki', 'la']),
          sentence(['heavy', 'rain', 'is'], ['ki', 'la', 'zu']),
          sentence(['rain', 'is', 'welcome'], ['zu', 'pe', 'ki'])
        ],
        ask: (m) => m[words.indexOf('rain')]
      };
    }
  },
  {
    id: rds(28),
    set: 'mixed',
    texts: ['How is Q related to S?', 'S is the son of Q’s husband.', 'P is the father of R.', 'R and S are brothers.'],
    problem: () => ({
      worlds: familyWorlds(['P', 'Q', 'R', 'S']),
      statements: [
        (w) => w.m === 'Q' && w.kids.includes('S') && w.gender.S === 'M',
        (w) => w.f === 'P' && w.kids.includes('R'),
        (w) => w.kids.includes('R') && w.kids.includes('S') && w.gender.R === 'M' && w.gender.S === 'M'
      ],
      ask: (w) => relationIn(w, 'Q', 'S')
    })
  },
  arrangement(rds(29), 'singles', 'circle', ['Uma', 'Varun', 'Wasim', 'Xavier', 'Yash', 'Zara'], { q: 'opp', p: 0 }, [[side(1, 0, 'left', 2)], [side(4, 1, 'right', 1)], [side(2, 0, 'right', 3)]]),
  arrangement(rds(30), 'pairs', 'floors', ['Amar', 'Bhanu', 'Chitra', 'Daksh', 'Elina', 'Firoz', 'Gita'], { q: 'at', seat: 3 }, [
    [side(3, 6, 'left', 1)],
    [side(4, 6, 'right', 2), side(2, 1, 'right', 2)],
    [side(6, 1, 'left', 3), side(4, 5, 'left', 2)]
  ]),
  arrangement(rds(31), 'singles', 'row', ['Hari', 'Isha', 'Jai', 'Kusum', 'Lalit', 'Mitali'], { q: 'pos', p: 0 }, [
    [side(1, 0, 'left', 2), pos(1, 2)],
    [{ t: 'notAdj', p: 0, q: 2 }, side(3, 0, 'right', 1)],
    [{ t: 'notEnd', p: 1 }]
  ]),
  arrangement(rds(32), 'mixed', 'circle', ['Naina', 'Omkar', 'Prem', 'Ritu', 'Sameer', 'Tanu', 'Uday', 'Vani'], { q: 'opp', p: 1 }, [[side(0, 6, 'left', 2)], [side(4, 6, 'right', 2)], [side(3, 4, 'left', 3)]]),
  {
    id: rds(33),
    set: 'pairs',
    texts: ['walks 5 km, turns 90° and walks 3 km, turns 90° again and walks 5 km', 'In which direction is Meera now from her starting point?', 'Her second walk was towards the east.', 'Her last walk was towards the south.', 'She turned to the same side both times.'],
    problem: () => {
      const walk = ({ s, t1, t2 }) => {
        let f = DIRS.indexOf(s);
        const dirs = [DIRS[f]];
        f = (f + (t1 === 'right' ? 1 : 3)) % 4;
        dirs.push(DIRS[f]);
        f = (f + (t2 === 'right' ? 1 : 3)) % 4;
        dirs.push(DIRS[f]);
        const [x, y] = dirs.reduce(([x0, y0], d, i) => [x0 + COMPASS[d][0] * [5, 3, 5][i], y0 + COMPASS[d][1] * [5, 3, 5][i]], [0, 0]);
        return { dirs, x, y };
      };
      return {
        worlds: product({ s: DIRS, t1: ['left', 'right'], t2: ['left', 'right'] }),
        statements: [(w) => walk(w).dirs[1] === 'east', (w) => walk(w).dirs[2] === 'south', (w) => w.t1 === w.t2],
        ask: (w) => {
          const { x, y } = walk(w);
          return dir8(x, y);
        }
      };
    }
  }
];

/* ------------------------------ quant ------------------------------ */

/** Whole numbers lo..hi in steps. */
const steps = (lo, hi, by = 1) => Array.from({ length: Math.floor((hi - lo) / by) + 1 }, (_, i) => lo + i * by);

export const DSQ3 = [
  {
    id: dsq(14),
    set: 'mixed',
    texts: ['What is Ravi’s present age?', 'Ravi is 6 years older than Sunil.', 'The sum of their present ages is 50 years.', 'Sunil’s present age is an even number.'],
    problem: (scale) => ({
      worlds: product({ r: range(1, 60 * scale), s: range(1, 60 * scale) }),
      statements: [(w) => w.r === w.s + 6, (w) => w.r + w.s === 50, (w) => w.s % 2 === 0],
      ask: (w) => w.r
    })
  },
  {
    id: dsq(15),
    set: 'pairs',
    texts: ['What is the value of A?', 'A is a multiple of 7.', 'B is 14 more than A.', 'A + B = 56.'],
    problem: (scale) => ({
      worlds: product({ a: range(1, 100 * scale), b: range(1, 100 * scale) }),
      statements: [(w) => w.a % 7 === 0, (w) => w.b - w.a === 14, (w) => w.a + w.b === 56],
      ask: (w) => w.a
    })
  },
  {
    id: dsq(16),
    set: 'singles',
    texts: ['What is the speed of the car?', 'The car covers 180 km in 3 hours.', 'The car is 20 km/h faster than the bus.', 'In 2 hours the car covers 40 km more than the bus.'],
    problem: (scale) => ({
      worlds: product({ c: range(1, 120 * scale), b: range(1, 120 * scale) }),
      statements: [(w) => 3 * w.c === 180, (w) => w.c - w.b === 20, (w) => 2 * w.c - 2 * w.b === 40],
      ask: (w) => w.c
    })
  },
  {
    id: dsq(17),
    set: 'pairs',
    texts: ['What is the cost price of the article?', 'The profit is 25% of the cost price.', 'The article was sold for more than ₹500.', 'The profit is ₹120.'],
    problem: (scale) => ({
      worlds: product({ c: range(1, 300 + 300 * scale), s: range(1, 400 + 300 * scale) }),
      statements: [(w) => 4 * w.s === 5 * w.c, (w) => w.s > 500, (w) => w.s - w.c === 120],
      ask: (w) => w.c
    })
  },
  {
    id: dsq(18),
    set: 'mixed',
    texts: ['What is Meena’s present age?', 'Four years ago, Meena was 32 years old.', 'Meena is three times as old as her daughter.', 'Six years from now, the sum of their ages will be 60 years.'],
    problem: (scale) => ({
      worlds: product({ m: range(1, 80 * scale), d: range(1, 80 * scale) }),
      statements: [(w) => w.m - 4 === 32, (w) => w.m === 3 * w.d, (w) => w.m + w.d + 12 === 60],
      ask: (w) => w.m
    })
  },
  {
    id: dsq(19),
    set: 'pairs',
    texts: ['What is the length of the train?', 'The train crosses a signal pole in 10 seconds.', 'The train crosses a platform in 25 seconds.', 'The platform is 180 m long.'],
    problem: (scale) => ({
      // Lengths in metres (in steps of 5 m, then 4 m), speed in whole metres per second.
      worlds: product({ l: steps(scale === 1 ? 5 : 4, 400, scale === 1 ? 5 : 4), p: steps(scale === 1 ? 5 : 4, 400, scale === 1 ? 5 : 4), v: range(1, 40) }),
      statements: [(w) => w.l === 10 * w.v, (w) => w.l + w.p === 25 * w.v, (w) => w.p === 180],
      ask: (w) => w.l
    })
  },
  {
    id: dsq(20),
    set: 'mixed',
    texts: ['In how many days can A alone finish the work?', 'A and B together can finish the work in 12 days.', 'B is more efficient than A.', 'B alone would take more than 15 days but fewer than 25 days.'],
    problem: (scale) => ({
      // Whole numbers of days for A alone and B alone.
      worlds: product({ a: range(1, 200 * scale), b: range(1, 200 * scale) }),
      statements: [(w) => 12 * (w.a + w.b) === w.a * w.b, (w) => w.b < w.a, (w) => w.b > 15 && w.b < 25],
      ask: (w) => w.a
    })
  },
  {
    id: dsq(21),
    set: 'mixed',
    texts: ['What is Charu’s present age?', 'The average present age of Arjun, Bhavna and Charu is 20 years.', 'Arjun is 4 years older than Bhavna.', 'The ratio of Bhavna’s present age to Charu’s is 5 : 4.'],
    problem: (scale) => ({
      worlds: product({ a: range(1, 40 + 20 * scale), b: range(1, 40 + 20 * scale), c: range(1, 40 + 20 * scale) }),
      statements: [(w) => w.a + w.b + w.c === 60, (w) => w.a === w.b + 4, (w) => 4 * w.b === 5 * w.c],
      ask: (w) => w.c
    })
  },
  {
    id: dsq(22),
    set: 'mixed',
    texts: ['What is the principal?', 'The simple interest on it for 3 years is ₹1,200.', 'The compound interest on it for 2 years, compounded yearly, exceeds the simple interest for 2 years by ₹32.', 'The rate of interest is 8% per annum.'],
    problem: (scale) => ({
      // Principal in whole rupees, rate a whole percentage.
      worlds: product({ p: range(1, 20000 * scale), r: range(1, 10 + 10 * scale) }),
      statements: [(w) => w.p * w.r * 3 === 120000, (w) => w.p * w.r * w.r === 320000, (w) => w.r === 8],
      ask: (w) => w.p
    })
  }
];
