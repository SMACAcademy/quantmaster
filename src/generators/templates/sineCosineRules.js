/**
 * The sine and cosine rules (sine-cosine-rules) and two locus and area
 * templates for coordinate geometry.
 *
 * Answers come from the rules as taught (utils/triangleRules.js). Each
 * `verify` takes another route: the triangle is placed on axes (two sides and
 * the angle between them, or two angles and the side between them) and its
 * sides, angles and area are read back as distances, atan2 angles and the
 * shoelace area; the ambiguous case is counted from the cosine-rule quadratic
 * in whole numbers (discriminant and Vieta's sum and product); a collinear
 * point is checked on the line's equation; a perpendicular bisector is checked
 * by testing points on it for equal distances.
 */

import { nearlyEqual } from '../core.js';
import { surdValue } from '../../utils/trigExtras.js';
import {
  COS2,
  SIN_SQ4,
  angleAt,
  cosDeg,
  dist,
  placeByASA,
  placeBySAS,
  placeBySides,
  shoelace,
  sinDeg,
  ssaCase,
  surdText
} from '../../utils/triangleRules.js';

const TOPIC = 'sine-cosine-rules';
const deg = (v) => `${v}°`;
const minus = (n) => (n < 0 ? `−${Math.abs(n)}` : String(n));

/** Whole-number triangles with a 60° or 120° angle between p and q, opposite r. */
const EISENSTEIN = [
  { p: 5, q: 8, r: 7, angle: 60 },
  { p: 3, q: 8, r: 7, angle: 60 },
  { p: 7, q: 15, r: 13, angle: 60 },
  { p: 8, q: 15, r: 13, angle: 60 },
  { p: 5, q: 21, r: 19, angle: 60 },
  { p: 16, q: 21, r: 19, angle: 60 },
  { p: 3, q: 5, r: 7, angle: 120 },
  { p: 7, q: 8, r: 13, angle: 120 },
  { p: 5, q: 16, r: 19, angle: 120 },
  { p: 11, q: 24, r: 31, angle: 120 }
];

const SETTINGS = [
  { names: ['A', 'B', 'C'], unit: 'cm', story: null },
  { names: ['J', 'P', 'Q'], unit: 'km', story: 'roads' },
  { names: ['H', 'S', 'T'], unit: 'km', story: 'ships' },
  { names: ['P', 'Q', 'R'], unit: 'm', story: 'plot' }
];

/** The standard angles the sine-rule template draws from (their sines are √1/2 … √4/2). */
const STANDARD = [30, 45, 60, 90, 120, 135];

export const sineCosineRulesTemplates = [
  /* ------------------------- cosine rule: a side ------------------------- */
  {
    id: 'scr-gen-cosine-side',
    version: 1,
    topicId: TOPIC,
    conceptId: 'scr-cosine',
    difficulty: 'easy',
    type: 'numerical_input',
    formulaIds: ['scr-cos-side-f', 'scr-sc-60-120'],
    estimatedSeconds: 50,
    params(rng) {
      const t = rng.pick(EISENSTEIN);
      const k = t.r * 3 <= 60 ? rng.pick([1, 1, 2, 3]) : 1;
      const setting = rng.pick(SETTINGS);
      const swap = rng.chance(0.5);
      return { p: (swap ? t.q : t.p) * k, q: (swap ? t.p : t.q) * k, r: t.r * k, angle: t.angle, setting: SETTINGS.indexOf(setting) };
    },
    answer: ({ r }) => r,
    // Place the two sides on axes and measure the gap between their ends.
    verify: ({ p, q, angle }, value) => nearlyEqual(dist([p, 0], [q * cosDeg(angle), q * sinDeg(angle)]), value, 1e-9),
    render({ p, q, r, angle, setting }) {
      const { names, unit, story } = SETTINGS[setting];
      const [X, Y, Z] = names;
      const sign = angle === 60 ? '−' : '+';
      const question =
        story === 'roads'
          ? `Two straight roads leave a junction ${X} at an angle of ${angle}°. One traveller goes ${p} ${unit} along one road to ${Y} and another ${q} ${unit} along the other to ${Z}. How far apart are ${Y} and ${Z}, in ${unit}?`
          : story === 'ships'
            ? `Two ships leave harbour ${X} on straight courses ${angle}° apart. Ship ${Y} sails ${p} ${unit} and ship ${Z} sails ${q} ${unit}. How far apart are the ships now, in ${unit}?`
            : story === 'plot'
              ? `A triangular plot ${X}${Y}${Z} has ${X}${Y} = ${p} ${unit}, ${X}${Z} = ${q} ${unit} and ∠${X} = ${angle}°. How long is the third side ${Y}${Z}, in ${unit}?`
              : `In triangle ${X}${Y}${Z}, ${X}${Y} = ${p} ${unit}, ${X}${Z} = ${q} ${unit} and ∠${X} = ${angle}°. How long is ${Y}${Z}, in ${unit}?`;
      return {
        question,
        figure: {
          type: 'triangle',
          sides: [r, q, p],
          names: [X, Y, Z],
          sideLabels: ['?', `${q} ${unit}`, `${p} ${unit}`],
          angleLabels: [deg(angle), '', ''],
          caption: `Triangle ${X}${Y}${Z}`,
          ariaSummary: `Triangle ${X}${Y}${Z} with ${X}${Y} = ${p} ${unit}, ${X}${Z} = ${q} ${unit}, an angle of ${angle} degrees at ${X}, and ${Y}${Z} unknown.`
        },
        explanation: `The ${angle}° angle is between the two known sides, so use the cosine rule: ${Y}${Z}² = ${p}² + ${q}² − 2 × ${p} × ${q} × cos ${angle}°. cos ${angle}° = ${angle === 60 ? '½' : '−½'}, so the last term is ${sign}${p * q}: ${p * p} + ${q * q} ${sign} ${p * q} = ${r * r}, and ${Y}${Z} = ${r} ${unit}.`,
        solutionSteps: [`${Y}${Z}² = ${p}² + ${q}² − 2 × ${p} × ${q} × cos ${angle}°.`, `= ${p * p} + ${q * q} ${sign} ${p * q} = ${r * r}.`, `${Y}${Z} = √${r * r} = ${r} ${unit}.`],
        method: angle === 60 ? 'Cosine rule; at 60° the term is −pq.' : 'Cosine rule; at 120° the cosine is negative, so the term is +pq.',
        hints: ['Two sides and the angle between them: which rule gives the third side?', `cos ${angle}° = ${angle === 60 ? '½' : '−½'}, so 2 × ${p} × ${q} × cos ${angle}° = ${angle === 60 ? '' : '−'}${p * q}.`],
        commonMistakes: [angle === 60 ? 'Adding pq instead of subtracting it (that is the 120° form).' : 'Subtracting pq: cos 120° is negative, so the term is added.', 'Using Pythagoras when the angle is not 90°.']
      };
    }
  },

  /* ------------------------- cosine rule: an angle ------------------------- */
  {
    id: 'scr-gen-angle',
    version: 1,
    topicId: TOPIC,
    conceptId: 'scr-cosine',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['scr-cos-angle-f', 'scr-sc-largest'],
    formatValue: (v) => deg(v),
    estimatedSeconds: 55,
    params(rng) {
      const t = rng.pick(EISENSTEIN);
      const k = rng.pick([1, 1, 2]);
      return { sides: rng.shuffle([t.p * k, t.q * k, t.r * k]), r: t.r * k, angle: t.angle };
    },
    answer: ({ angle }) => angle,
    distractors: ({ angle }) => [
      { value: 180 - angle, why: 'dropped the sign of the cosine' },
      { value: 90, why: 'assumed a right angle' },
      { value: angle === 60 ? 30 : 150, why: 'took the angle whose sine, not cosine, is ½' },
      { value: angle === 60 ? 45 : 135, why: 'guessed from the size' }
    ],
    // Place the triangle by its sides and measure the angle opposite r with atan2.
    verify: ({ sides, r }, value) => {
      const others = sides.filter((s, i) => i !== sides.indexOf(r));
      const [A, B, C] = placeBySides(r, others[0], others[1]);
      return nearlyEqual(angleAt(A, B, C), value, 1e-9);
    },
    render({ sides, r, angle }) {
      const others = sides.filter((s, i) => i !== sides.indexOf(r));
      const [p, q] = others;
      const top = p * p + q * q - r * r;
      return {
        question: `A triangle has sides ${sides[0]} cm, ${sides[1]} cm and ${sides[2]} cm. What is the angle opposite the side of ${r} cm?`,
        explanation: `Cosine rule for the angle: cos θ = (${p}² + ${q}² − ${r}²) ÷ (2 × ${p} × ${q}) = ${minus(top)}/${2 * p * q} = ${angle === 60 ? '½' : '−½'}, so θ = ${angle}°. ${angle === 120 ? 'The cosine is negative, so the angle is obtuse; 60° would drop that sign.' : 'The cosine is positive, so the angle is acute; 120° would have cosine −½.'} 90° would need ${r}² = ${p}² + ${q}², which is false, and ${angle === 60 ? '30°' : '150°'} is the angle whose sine is ½.`,
        solutionSteps: [`cos θ = (${p}² + ${q}² − ${r}²) ÷ (2 × ${p} × ${q}).`, `= (${p * p} + ${q * q} − ${r * r}) ÷ ${2 * p * q} = ${minus(top)}/${2 * p * q} = ${angle === 60 ? '½' : '−½'}.`, `θ = ${angle}°.`],
        method: 'Cosine rule for an angle: the side opposite it is the one subtracted.',
        hints: ['cos θ = (sum of the squares of the other two sides − the opposite side squared) ÷ (2 × the other two).', `The numerator is ${minus(top)}; watch its sign.`],
        commonMistakes: ['Dropping the sign of the cosine and giving the supplement.', 'Subtracting the square of a side that is not opposite the angle.']
      };
    }
  },

  /* ------------------------- sine rule: a side, exactly ------------------------- */
  {
    id: 'scr-gen-sine-side',
    version: 1,
    topicId: TOPIC,
    conceptId: 'scr-sine',
    difficulty: 'easy',
    type: 'single_choice',
    formulaIds: ['scr-sine-f'],
    estimatedSeconds: 50,
    params(rng) {
      const A = rng.pick(STANDARD);
      const B = rng.pick(STANDARD.filter((b) => b !== A && A + b < 180));
      if (B === undefined) return null;
      return { A, B, a: rng.int(2, 12) * 2 };
    },
    answer: ({ A, B, a }) => surdText(a, SIN_SQ4[A], SIN_SQ4[A] * SIN_SQ4[B]),
    distractors: ({ A, B, a }) => {
      const X = SIN_SQ4[A];
      const Y = SIN_SQ4[B];
      const out = [
        { value: surdText(a, Y, X * Y), why: 'turned the ratio upside down' },
        { value: surdText(2 * a, X, X), why: 'stopped at a ÷ sin A' },
        { value: surdText(a, 2, Y), why: 'multiplied by sin B and did not divide by sin A' },
        { value: surdText(a * B, A, 1), why: 'made the sides proportional to the angles instead of their sines' }
      ];
      const cA = COS2[A] === undefined ? null : 4 - X;
      const cB = 4 - Y;
      if (A !== 90 && B !== 90 && cA) out.push({ value: surdText(a, cA, cA * cB), why: 'used the cosines' });
      return out;
    },
    // Two angles and a side between them on axes; the sides are read back as distances.
    verify: ({ A, B, a }, value) => {
      const [P, Q, R] = placeByASA(A, B, 1);
      const scale = a / dist(Q, R);
      return nearlyEqual(surdValue(value), dist(R, P) * scale, 1e-9);
    },
    render({ A, B, a }) {
      const C = 180 - A - B;
      const ratio = a / sinDeg(A);
      const sinText = { 30: '½', 45: '√2/2', 60: '√3/2', 90: '1', 120: '√3/2', 135: '√2/2' };
      const answer = surdText(a, SIN_SQ4[A], SIN_SQ4[A] * SIN_SQ4[B]);
      return {
        question: `In triangle ABC, ∠A = ${A}°, ∠B = ${B}° and BC = ${a} cm. How long is CA, in cm?`,
        figure: {
          type: 'triangle',
          sides: [a, ratio * sinDeg(B), ratio * sinDeg(C)],
          sideLabels: [`${a} cm`, '?', ''],
          angleLabels: [deg(A), deg(B), ''],
          caption: 'Triangle ABC',
          ariaSummary: `Triangle ABC with angle A ${A} degrees, angle B ${B} degrees, BC ${a} cm and CA unknown.`
        },
        explanation: `BC = a is opposite A and CA = b is opposite B, so b = a × sin B ÷ sin A = ${a} × ${sinText[B]} ÷ ${sinText[A]} = ${answer} cm. Turning the ratio upside down gives a × sin A ÷ sin B instead; a ÷ sin A alone is 2R, the circumcircle's diameter, not a side; and the sides are proportional to the sines of the angles, not to the angles themselves.`,
        solutionSteps: [`a ÷ sin A = ${a} ÷ ${sinText[A]} = ${surdText(2 * a, SIN_SQ4[A], SIN_SQ4[A])} (= 2R).`, `b = 2R × sin B = ${surdText(2 * a, SIN_SQ4[A], SIN_SQ4[A])} × ${sinText[B]}.`, `b = ${answer} cm.`],
        method: 'Common ratio from the known side and its opposite angle, times the sine of the other angle.',
        hints: ['Which side is opposite ∠A, and which is opposite ∠B?', `a/sin A = b/sin B with sin ${A}° = ${sinText[A]} and sin ${B}° = ${sinText[B]}.`],
        commonMistakes: ['Writing b = a × sin A ÷ sin B (the ratio upside down).', 'Stopping at a ÷ sin A, which is 2R.']
      };
    }
  },

  /* ------------------------- area: ½ab sin C, exactly ------------------------- */
  {
    id: 'scr-gen-area',
    version: 1,
    topicId: TOPIC,
    conceptId: 'scr-area',
    difficulty: 'easy',
    type: 'single_choice',
    formulaIds: ['scr-area-f'],
    estimatedSeconds: 45,
    params(rng) {
      const angle = rng.pick([30, 45, 60, 120, 135, 150]);
      const p = rng.int(3, 16);
      const q = rng.int(3, 16);
      if (p === q) return null;
      return { p, q, angle };
    },
    answer: ({ p, q, angle }) => surdText(p * q, 4, SIN_SQ4[angle] ?? 1),
    distractors: ({ p, q, angle }) => {
      const s4 = SIN_SQ4[angle] ?? 1;
      return [
        { value: surdText(p * q, 2, s4), why: 'forgot the ½' },
        { value: surdText(p * q, 4, 4 - s4), why: 'used the cosine' },
        { value: surdText(p * q, 2, 1), why: 'took ½ × p × q as if the angle were 90°' },
        { value: surdText(p * q, 1, 1), why: 'multiplied the two sides' }
      ];
    },
    // Place the two sides on axes and take the shoelace area.
    verify: ({ p, q, angle }, value) => nearlyEqual(surdValue(value), shoelace(...placeBySAS(p, q, angle)), 1e-9),
    render({ p, q, angle }) {
      const s4 = SIN_SQ4[angle];
      const sinText = { 1: '½', 2: '√2/2', 3: '√3/2' }[s4];
      const third = Math.sqrt(p * p + q * q - 2 * p * q * cosDeg(angle));
      const answer = surdText(p * q, 4, s4);
      return {
        question: `Two sides of a triangle are ${p} cm and ${q} cm, and the angle between them is ${angle}°. What is its area, in cm²?`,
        figure: {
          type: 'triangle',
          sides: [third, p, q],
          sideLabels: ['', `${p} cm`, `${q} cm`],
          angleLabels: [deg(angle), '', ''],
          caption: 'Two sides and the angle between them',
          ariaSummary: `A triangle with sides ${p} cm and ${q} cm meeting at ${angle} degrees.`
        },
        explanation: `Area = ½ × ${p} × ${q} × sin ${angle}°${angle > 90 ? `, and sin ${angle}° = sin ${180 - angle}°` : ''} = ${sinText}. So the area is ½ × ${p * q} × ${sinText} = ${answer} cm². Leaving out the ½ doubles it; using the cosine, or ½ × ${p} × ${q} as if the angle were 90°, gives a different number.`,
        solutionSteps: [`Area = ½ × ${p} × ${q} × sin ${angle}°.`, `sin ${angle}° = ${sinText}.`, `Area = ${answer} cm².`],
        method: 'Half the product of two sides times the sine of the angle between them.',
        hints: ['Area = ½ab sin C, with C the angle between a and b.', angle > 90 ? `sin ${angle}° = sin ${180 - angle}°.` : `sin ${angle}° = ${sinText}.`],
        commonMistakes: ['Forgetting the ½.', 'Using cos instead of sin.']
      };
    }
  },

  /* ------------------------- the ambiguous case ------------------------- */
  {
    id: 'scr-gen-ssa',
    version: 1,
    topicId: TOPIC,
    conceptId: 'scr-ambiguous',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['scr-ambiguous-f'],
    optionOrder: ['No triangle', 'Exactly one triangle', 'Exactly two triangles', 'Exactly one, right-angled'],
    estimatedSeconds: 55,
    params(rng) {
      const A = rng.pick([30, 30, 45, 60, 120, 135, 150]);
      const b = A === 30 ? rng.int(2, 8) * 2 : rng.int(4, 16);
      const h = b * sinDeg(A);
      const want = A > 90 ? rng.pick(['none', 'one']) : rng.pick(A === 30 ? ['none', 'right', 'two', 'two', 'one'] : ['none', 'two', 'two', 'one']);
      let a;
      if (want === 'right') a = h;
      else if (A > 90) a = want === 'one' ? b + rng.int(1, 6) : rng.int(Math.max(1, b - 6), b);
      else if (want === 'none') a = rng.int(1, Math.ceil(h) - 1);
      else if (want === 'two') a = rng.int(Math.floor(h) + 1, b - 1);
      else a = rng.int(b, b + 6);
      if (!(a > 0) || !Number.isInteger(a)) return null;
      return { A, b, a };
    },
    answer: ({ A, b, a }) => {
      const { count, right } = ssaCase(A, b, a);
      return count === 0 ? 'No triangle' : count === 2 ? 'Exactly two triangles' : right ? 'Exactly one, right-angled' : 'Exactly one triangle';
    },
    distractors: () => ['No triangle', 'Exactly one triangle', 'Exactly two triangles', 'Exactly one, right-angled'].map((value) => ({ value })),
    // The cosine rule c² − 2bc cos A + (b² − a²) = 0 has one root per triangle. In whole numbers: 4 × discriminant ÷ 4 = 4a² − b² × (4 sin²A); Vieta's sum has the sign of cos A, the product is b² − a².
    verify: ({ A, b, a }, value) => {
      const disc = 4 * a * a - b * b * SIN_SQ4[A];
      const sum = Math.sign(cosDeg(A));
      const product = b * b - a * a;
      let count;
      if (disc < 0) count = 0;
      else if (disc === 0) count = sum > 0 ? 1 : 0;
      else if (product < 0) count = 1;
      else if (product === 0) count = sum > 0 ? 1 : 0;
      else count = sum > 0 ? 2 : 0;
      const right = disc === 0 && count === 1;
      const text = count === 0 ? 'No triangle' : count === 2 ? 'Exactly two triangles' : right ? 'Exactly one, right-angled' : 'Exactly one triangle';
      return text === value;
    },
    render({ A, b, a }) {
      const { count, right } = ssaCase(A, b, a);
      const s4 = SIN_SQ4[A];
      const hText = surdText(b, 2, s4);
      const obtuse = A > 90;
      const reason = obtuse
        ? a > b
          ? `A is obtuse, so BC must be the longest side; ${a} > ${b}, so there is exactly one triangle.`
          : `A is obtuse, so BC must be longer than AC; ${a} ≤ ${b}, so there is no triangle.`
        : count === 0
          ? `BC = ${a} is shorter than the height ${hText}, so it cannot reach the base: no triangle.`
          : right
            ? `BC = ${a} equals the height ${hText}, so it meets the base once, at a right angle.`
            : count === 2
              ? `${hText} < ${a} < ${b}: BC reaches the base on both sides of the foot of the height, so there are two triangles.`
              : `BC = ${a} is at least AC = ${b}, so the second meeting point falls on or behind A: one triangle.`;
      return {
        question: `How many different triangles ABC have ∠A = ${A}°, AC = ${b} cm and BC = ${a} cm?`,
        explanation: `This is the ambiguous case: the angle A, the side AC next to it and the side BC opposite it. ${obtuse ? '' : `The height from C to the base is AC × sin A = ${b} × sin ${A}° = ${hText}. `}${reason}`,
        solutionSteps: obtuse ? [`∠A = ${A}° is obtuse, so it must face the longest side.`, `Compare BC = ${a} with AC = ${b}.`, reason] : [`Height h = AC × sin A = ${hText} (about ${(b * sinDeg(A)).toFixed(2)}).`, `Compare h, BC = ${a} and AC = ${b}.`, reason],
        method: 'Compare the opposite side with the height b sin A and with b; an obtuse A needs the opposite side to be the longest.',
        hints: [obtuse ? 'An obtuse angle must face the longest side of the triangle.' : 'Find the height from C to the line AB: AC × sin A.', obtuse ? `Is BC longer than AC?` : `Is BC less than the height, equal to it, between it and AC, or at least AC?`],
        commonMistakes: ['Solving sin B once and forgetting the obtuse angle 180° − B.', 'Counting a second triangle when BC is at least AC, so the second point falls behind A.']
      };
    }
  },

  /* ------------------------- coordinate geometry: collinear points ------------------------- */
  {
    id: 'cg-gen-collinear-k',
    version: 1,
    topicId: 'coordinate-geometry',
    conceptId: 'cg-area',
    difficulty: 'easy',
    type: 'numerical_input',
    formulaIds: ['cg-area-f', 'cg-sc-area'],
    estimatedSeconds: 50,
    params(rng) {
      const x1 = rng.int(-4, 4);
      const y1 = rng.int(-4, 6);
      const dx = rng.int(1, 4);
      const m = rng.pick([-3, -2, -1, 1, 2, 3]);
      const s = rng.pick([2, 3]);
      return { x1, y1, x2: x1 + dx, y2: y1 + m * dx, x3: x1 + s * dx };
    },
    // Zero area: x1(y2 − k) + x2(k − y1) + x3(y1 − y2) = 0 is linear in k.
    answer: ({ x1, y1, x2, y2, x3 }) => (x1 * y2 - x2 * y1 + x3 * (y1 - y2)) / (x1 - x2),
    // On the line through the first two points, by its slope.
    verify: ({ x1, y1, x2, y2, x3 }, value) => nearlyEqual(value, y1 + ((x3 - x1) * (y2 - y1)) / (x2 - x1)),
    render({ x1, y1, x2, y2, x3 }) {
      const k = y1 + ((x3 - x1) * (y2 - y1)) / (x2 - x1);
      const p = (x, y) => `(${minus(x)}, ${minus(y)})`;
      const D0 = x2 * (-y1) + x3 * (y1 - y2);
      return {
        question: `For what value of k are the points ${p(x1, y1)}, ${p(x2, y2)} and (${minus(x3)}, k) in a straight line?`,
        explanation: `Three points are collinear exactly when the triangle they make has zero area: ${minus(x1)}(${minus(y2)} − k) + ${minus(x2)}(k − ${minus(y1)}) + ${minus(x3)}(${minus(y1)} − ${minus(y2)}) = 0. Solving gives k = ${minus(k)}. Check with slopes: from the first point to the second the slope is ${minus((y2 - y1) / (x2 - x1))}, and to (${minus(x3)}, ${minus(k)}) it is the same.`,
        solutionSteps: [`Set the area expression to 0: ${minus(x1)}(${minus(y2)} − k) + ${minus(x2)}(k − ${minus(y1)}) + ${minus(x3)}(${minus(y1 - y2)}) = 0.`, `${minus(x2 - x1)}k ${D0 + x1 * y2 < 0 ? '−' : '+'} ${Math.abs(D0 + x1 * y2)} = 0.`, `k = ${minus(k)}.`],
        method: 'Collinear points make a triangle of area 0 (or: equal slopes).',
        hints: ['Collinear means the "triangle" has no area, or the slopes are equal.', `Slope from the first point to the second: (${minus(y2)} − ${minus(y1)}) ÷ (${minus(x2)} − ${minus(x1)}).`],
        commonMistakes: ['Mixing up which coordinate goes with which in the area formula.', 'Using the slope the wrong way up (run over rise).']
      };
    }
  },

  /* ------------------------- coordinate geometry: the perpendicular bisector ------------------------- */
  {
    id: 'cg-gen-perp-bisector',
    version: 1,
    topicId: 'coordinate-geometry',
    conceptId: 'cg-locus',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['cg-locus-f', 'cg-parallelperp-f'],
    estimatedSeconds: 70,
    params(rng) {
      const x1 = rng.int(-5, 5);
      const y1 = rng.int(-5, 5);
      const dx = rng.int(-3, 3) * 2;
      const dy = rng.int(-3, 3) * 2;
      if (dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy)) return null;
      return { x1, y1, x2: x1 + dx, y2: y1 + dy };
    },
    answer: (pr) => lineText(...bisector(pr)),
    distractors: (pr) => {
      const { x1, y1, x2, y2 } = pr;
      const [p, q, r] = bisector(pr);
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      // Parallel to AB through the midpoint: direction (dx, dy) gives dy·x − dx·y = const.
      const g = gcdAll(y2 - y1, x2 - x1);
      const pp = (y2 - y1) / g;
      const qq = -(x2 - x1) / g;
      return [
        { value: lineText(pp, qq, pp * mx + qq * my), why: 'used the slope of AB, not the perpendicular slope' },
        { value: lineText(p, q, -r), why: 'moved the constant to the wrong side' },
        { value: lineText(p, -q, p * mx - q * my), why: 'a sign slip on y' },
        { value: lineText(p, q, p * x1 + q * y1), why: 'took the line through A instead of the midpoint' }
      ];
    },
    // Two points on the answer line must each be as far from A as from B.
    verify: ({ x1, y1, x2, y2 }, value) => {
      const line = parseLine(value);
      if (!line) return false;
      const [p, q, r] = line;
      const pts = q !== 0 ? [[0, r / q], [q, (r - p * q) / q]] : [[r / p, 0], [r / p, 1]];
      return pts.every(([x, y]) => nearlyEqual(Math.hypot(x - x1, y - y1), Math.hypot(x - x2, y - y2), 1e-9));
    },
    render(pr) {
      const { x1, y1, x2, y2 } = pr;
      const answer = lineText(...bisector(pr));
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const p = (x, y) => `(${minus(x)}, ${minus(y)})`;
      const slope = (y2 - y1) / (x2 - x1);
      return {
        question: `A point P(x, y) moves so that it is always the same distance from A${p(x1, y1)} and B${p(x2, y2)}. What is the equation of its path?`,
        explanation: `PA = PB means P is on the perpendicular bisector of AB. Squaring PA² = PB² and expanding, the x² and y² cancel and a straight line is left: ${answer}. It passes through the midpoint ${p(mx, my)} and is perpendicular to AB (slope of AB ${fracText(y2 - y1, x2 - x1)}, so the bisector's slope is ${fracText(-(x2 - x1), y2 - y1)}). A line with AB's own slope is parallel to AB, not perpendicular; a line through A instead of the midpoint is not equidistant.`,
        solutionSteps: [`PA² = PB²: (x − ${minus(x1)})² + (y − ${minus(y1)})² = (x − ${minus(x2)})² + (y − ${minus(y2)})².`, `The squares cancel: ${2 * (x2 - x1)}x + ${2 * (y2 - y1)}y = ${x2 * x2 + y2 * y2 - x1 * x1 - y1 * y1} (signs as they fall).`, `Simplify: ${answer}. Check: the midpoint ${p(mx, my)} lies on it.`],
        method: 'Locus: write the condition with P = (x, y), square, expand and simplify.',
        hints: ['The set of points equally far from A and B is the perpendicular bisector of AB.', `It passes through the midpoint ${p(mx, my)} with slope ${fracText(-(x2 - x1), y2 - y1)} (AB has slope ${slope === Math.round(slope) ? minus(slope) : fracText(y2 - y1, x2 - x1)}).`],
        commonMistakes: ['Using the slope of AB instead of the negative reciprocal.', 'Forgetting that the line must pass through the midpoint of AB.']
      };
    }
  }
];

/* ------------------------------ helpers for the line templates ------------------------------ */

function gcdAll(...ns) {
  const g2 = (x, y) => {
    let [p, q] = [Math.abs(x), Math.abs(y)];
    while (q) [p, q] = [q, p % q];
    return p;
  };
  return ns.reduce((acc, n) => g2(acc, n), 0) || 1;
}

/** The perpendicular bisector of AB as px + qy = r in lowest whole terms, p > 0. */
function bisector({ x1, y1, x2, y2 }) {
  // PA² = PB²  ⇒  2(x2 − x1)x + 2(y2 − y1)y = x2² + y2² − x1² − y1²
  let p = 2 * (x2 - x1);
  let q = 2 * (y2 - y1);
  let r = x2 * x2 + y2 * y2 - x1 * x1 - y1 * y1;
  const g = gcdAll(p, q, r);
  [p, q, r] = [p / g, q / g, r / g];
  if (p < 0) [p, q, r] = [-p, -q, -r];
  return [p, q, r];
}

/** "3x − 2y = 4" from p, q, r (p > 0 when possible). */
function lineText(p, q, r) {
  if (p < 0 || (p === 0 && q < 0)) [p, q, r] = [-p, -q, -r];
  const g = gcdAll(p, q, r);
  [p, q, r] = [p / g, q / g, r / g];
  const term = (c, v) => (c === 1 ? v : c === -1 ? `−${v}` : `${minus(c)}${v}`);
  const x = p === 0 ? '' : term(p, 'x');
  const y = q === 0 ? '' : x ? `${q < 0 ? ' − ' : ' + '}${Math.abs(q) === 1 ? 'y' : `${Math.abs(q)}y`}` : term(q, 'y');
  return `${x}${y} = ${minus(r)}`;
}

/** Reads "3x − 2y = 4" back as [3, −2, 4]; null if it is not that shape. */
function parseLine(text) {
  const src = String(text).replace(/−/g, '-').replace(/\s+/g, '');
  const m = /^(-?\d*)x(?:([+-]\d*)y)?=(-?\d+)$|^(-?\d*)y=(-?\d+)$/.exec(src);
  if (!m) return null;
  const coef = (s) => (s === '' || s === '+' ? 1 : s === '-' ? -1 : Number(s));
  if (m[4] !== undefined) return [0, coef(m[4]), Number(m[5])];
  return [coef(m[1]), m[2] === undefined ? 0 : coef(m[2]), Number(m[3])];
}

/** A slope as text: 2, −3/2. */
function fracText(top, bottom) {
  const g = gcdAll(top, bottom);
  let [t, b] = [top / g, bottom / g];
  if (b < 0) [t, b] = [-t, -b];
  return b === 1 ? minus(t) : `${minus(t)}/${b}`;
}

