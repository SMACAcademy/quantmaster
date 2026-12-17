/**
 * Word formation, alphabet test and digit arrangement, as set in bank prelims
 * and mains, SSC and RRB papers.
 *
 * Conventions (taught in the lessons too):
 *   - Letters are numbers: A = 1 ... Z = 26; counted from Z, a letter's place is 27 − n.
 *   - Dictionary order compares the first letter where two words differ; a word
 *     that is the start of another (CAR, CARE) comes first.
 *   - Letter pairs "with as many letters between them in the word as in the
 *     alphabet": a pair of places i < j counts when the letters are j − i apart
 *     in the alphabet. Both directions count (forward: the left letter comes
 *     first in the alphabet, as in B_D; backward: as in D_B), and so do
 *     neighbours (ST, or TS). Each pair of places is counted once.
 *   - Word formation: a letter may be used only as many times as it appears in
 *     the given word.
 *   - Digit arrangement: five 3-digit numbers; an operation changes each number
 *     on its own, then the new numbers are compared. Numbers are kept as
 *     strings of three digits.
 *
 * Every question type has two methods written separately, which the tests and
 * the generators' `verify` hold to each other:
 *   dictionary    dictionaryOrder (string comparison) / dictionaryOrderByRank
 *                 (each word's place = 1 + how many words beat it, letter by letter)
 *   pairs         letterPairs (places i < j, compare |gap| in the alphabet)
 *                 letterPairsByWalk (from each letter, step along the word and
 *                 along the alphabet together)
 *   formation     canForm (letter counts) / canFormByStriking (strike letters out)
 *   digits        applyOp (string surgery) / applyOpByValue (place values)
 */

import { ALPHABET, letter, pos } from './series.js';

export { ALPHABET, letter, pos };

/* ------------------------------ alphabet ------------------------------ */

/** The k-th letter from the left (A end) or the right (Z end). */
export const letterFromEnd = (k, end) => letter(end === 'left' ? k : 27 - k);

/** Place counted from the other end: 27 − n. */
export const otherEnd = (n) => 27 - n;

/**
 * "The m-th letter to the <dir> of the k-th letter from the <end>", by
 * arithmetic; null when it runs off the alphabet.
 */
export function relative({ k, end, m, dir }) {
  const base = end === 'left' ? k : 27 - k;
  return letter(base + (dir === 'right' ? m : -m));
}

/** The same by walking along the written alphabet. */
export function relativeByWalk({ k, end, m, dir }) {
  const line = end === 'left' ? ALPHABET : [...ALPHABET].reverse().join('');
  const start = line[k - 1];
  if (!start) return null;
  let i = ALPHABET.indexOf(start);
  for (let s = 0; s < m; s++) {
    i += dir === 'right' ? 1 : -1;
    if (i < 0 || i > 25) return null;
  }
  return ALPHABET[i];
}

/* ------------------------------ dictionary order ------------------------------ */

const upper = (w) => String(w).toUpperCase();

/** Words in dictionary order (by letters; a prefix comes first). */
export function dictionaryOrder(words) {
  return [...words].sort((a, b) => {
    const x = upper(a);
    const y = upper(b);
    return x < y ? -1 : x > y ? 1 : 0;
  });
}

/** Does word a come before word b? Letter by letter, by alphabet position. */
function before(a, b) {
  const x = upper(a);
  const y = upper(b);
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    if (pos(x[i]) !== pos(y[i])) return pos(x[i]) < pos(y[i]);
  }
  return x.length < y.length;
}

/** The same order, each word placed at 1 + the number of words before it. */
export function dictionaryOrderByRank(words) {
  const out = new Array(words.length);
  for (const w of words) out[words.filter((v) => before(v, w)).length] = w;
  return out;
}

/** The first place (0-based) where two words differ, or the shorter length. */
export function firstDifference(a, b) {
  const x = upper(a);
  const y = upper(b);
  let i = 0;
  while (i < x.length && i < y.length && x[i] === y[i]) i++;
  return i;
}

/* ------------------------------ letter pairs ------------------------------ */

/**
 * Pairs of places i < j whose letters are as far apart in the alphabet as
 * in the word. direction: 'both' (the bank convention), 'forward' (left letter
 * earlier in the alphabet) or 'backward'.
 * Returns [{ i, j, pair, between, dir }], between = j − i − 1.
 */
export function letterPairs(word, direction = 'both') {
  const w = upper(word);
  const out = [];
  for (let i = 0; i < w.length; i++) {
    for (let j = i + 1; j < w.length; j++) {
      const d = pos(w[j]) - pos(w[i]);
      const dir = d === j - i ? 'forward' : d === -(j - i) ? 'backward' : null;
      if (dir && (direction === 'both' || direction === dir)) out.push({ i, j, pair: w[i] + w[j], between: j - i - 1, dir });
    }
  }
  return out;
}

/**
 * The same count by walking: from each letter, step right along the word and
 * along the alphabet at the same time, forwards (A → Z) and backwards, and
 * count each time the letters match.
 */
export function letterPairsByWalk(word, direction = 'both') {
  const w = upper(word);
  let count = 0;
  for (let i = 0; i < w.length; i++) {
    const at = ALPHABET.indexOf(w[i]);
    for (let step = 1; i + step < w.length; step++) {
      if ((direction === 'both' || direction === 'forward') && ALPHABET[at + step] === w[i + step]) count++;
      if ((direction === 'both' || direction === 'backward') && at - step >= 0 && ALPHABET[at - step] === w[i + step]) count++;
    }
  }
  return count;
}

/* ------------------------------ letters rearranged in a word ------------------------------ */

/** The letters of a word in alphabetical order. */
export const sortLetters = (word) => [...upper(word)].sort().join('');

/** The same by counting sort over the alphabet. */
export function sortLettersByCount(word) {
  const w = upper(word);
  return [...ALPHABET].map((ch) => ch.repeat([...w].filter((c) => c === ch).length)).join('');
}

/** The n-th character from an end ('left' or 'right'), or null. */
export const nthFrom = (text, n, end) => (n >= 1 && n <= text.length ? text[end === 'left' ? n - 1 : text.length - n] : null);

/** How many places hold the same letter before and after. */
export const samePlaces = (a, b) => [...a].filter((ch, i) => ch === b[i]).length;

/** Each letter moved k places along the alphabet; null if any runs off. */
export function shiftLetters(word, k) {
  const out = [...upper(word)].map((ch) => letter(pos(ch) + k));
  return out.includes(null) ? null : out.join('');
}

export const VOWELS = 'AEIOU';
export const vowelCount = (word) => [...upper(word)].filter((ch) => VOWELS.includes(ch)).length;

/* ------------------------------ word formation ------------------------------ */

export function letterCounts(word) {
  const counts = {};
  for (const ch of upper(word)) counts[ch] = (counts[ch] || 0) + 1;
  return counts;
}

/** Letters the target needs beyond what the source has: [{ letter, need, have }]. */
export function shortfall(source, target) {
  const have = letterCounts(source);
  const need = letterCounts(target);
  return Object.keys(need)
    .sort()
    .filter((ch) => need[ch] > (have[ch] || 0))
    .map((ch) => ({ letter: ch, need: need[ch], have: have[ch] || 0 }));
}

/** Can target be written with the letters of source, each used at most as often as it appears? */
export const canForm = (source, target) => shortfall(source, target).length === 0;

/** The same by striking out: take each letter of target from a pool of source's letters. */
export function canFormByStriking(source, target) {
  const pool = [...upper(source)];
  for (const ch of upper(target)) {
    const i = pool.indexOf(ch);
    if (i < 0) return false;
    pool.splice(i, 1);
  }
  return true;
}

/** Uses every letter of source exactly once. */
export const isAnagram = (source, target) => upper(source).length === upper(target).length && canForm(source, target);

/** The letters at the given 1-based places. */
export const lettersAt = (word, places) => places.map((p) => upper(word)[p - 1]).join('');

/** Why a word cannot be formed, in words: "needs two Ts; EDUCATION has one". */
export function shortfallText(source, target) {
  const NUM = ['no', 'one', 'two', 'three', 'four'];
  return shortfall(source, target)
    .map((s) => (s.have === 0 ? `${upper(target)} needs ${s.letter}, which ${upper(source)} does not have` : `${upper(target)} needs ${NUM[s.need] || s.need} ${s.letter}s, but ${upper(source)} has only ${NUM[s.have]}`))
    .join('; ');
}

/* ------------------------------ digit arrangement ------------------------------ */

const digitsOf = (s) => [...s].map(Number);
const join = (ds) => (ds.every((d) => Number.isInteger(d) && d >= 0 && d <= 9) ? ds.join('') : null);

/**
 * Operations on one number (a string of digits). `apply` returns the new
 * string, or null when a digit would leave 0–9. `text` completes "If …".
 */
export const DIGIT_OPS = {
  none: { label: 'As given', text: 'the numbers are left as they are', apply: (s) => s },
  asc: { label: 'Digits ascending', text: 'the digits in each number are arranged in ascending order within the number', apply: (s) => [...s].sort().join('') },
  desc: { label: 'Digits descending', text: 'the digits in each number are arranged in descending order within the number', apply: (s) => [...s].sort().reverse().join('') },
  reverse: { label: 'Reverse', text: 'the digits of each number are written in reverse order', apply: (s) => [...s].reverse().join('') },
  swap12: { label: 'Swap 1st and 2nd', text: 'the first and the second digits of each number are interchanged', apply: (s) => s[1] + s[0] + s.slice(2) },
  swap13: { label: 'Swap 1st and 3rd', text: 'the first and the third digits of each number are interchanged', apply: (s) => s[2] + s[1] + s[0] },
  addFirst: { label: '+1 to 1st digit', text: '1 is added to the first digit of each number', apply: (s) => join([Number(s[0]) + 1, ...digitsOf(s.slice(1))]) },
  subLast: { label: '−1 from last digit', text: '1 is subtracted from the last digit of each number', apply: (s) => join([...digitsOf(s.slice(0, -1)), Number(s.at(-1)) - 1]) },
  oddPlus: { label: '+1 to odd digits', text: '1 is added to each odd digit of each number', apply: (s) => join(digitsOf(s).map((d) => (d % 2 ? d + 1 : d))) },
  evenMinus: { label: '−1 from even digits', text: '1 is subtracted from each even digit of each number', apply: (s) => join(digitsOf(s).map((d) => (d % 2 ? d : d - 1))) }
};

export const applyOp = (numbers, op) => numbers.map((s) => DIGIT_OPS[op].apply(s));

/**
 * The same operations by place value (hundreds, tens, units as numbers), for
 * 3-digit numbers; returns numbers (or null where a digit leaves 0–9).
 */
export function applyOpByValue(numbers, op) {
  return numbers.map((s) => {
    const n = Number(s);
    let h = Math.floor(n / 100);
    let t = Math.floor(n / 10) % 10;
    let u = n % 10;
    const lo = Math.min(h, t, u);
    const hi = Math.max(h, t, u);
    const mid = h + t + u - lo - hi;
    if (op === 'asc') [h, t, u] = [lo, mid, hi];
    else if (op === 'desc') [h, t, u] = [hi, mid, lo];
    else if (op === 'reverse' || op === 'swap13') [h, u] = [u, h];
    else if (op === 'swap12') [h, t] = [t, h];
    else if (op === 'addFirst') h += 1;
    else if (op === 'subLast') u -= 1;
    else if (op === 'oddPlus') [h, t, u] = [h, t, u].map((d) => d + (d & 1));
    else if (op === 'evenMinus') [h, t, u] = [h, t, u].map((d) => d - ((d + 1) & 1));
    if ([h, t, u].some((d) => d < 0 || d > 9)) return null;
    return h * 100 + t * 10 + u;
  });
}

/** Index of the largest / smallest value (numbers or digit strings); null on a tie. */
export function extremeIndex(values, which) {
  const nums = values.map(Number);
  const best = which === 'max' ? Math.max(...nums) : Math.min(...nums);
  const at = nums.map((v, i) => (v === best ? i : -1)).filter((i) => i >= 0);
  return at.length === 1 ? at[0] : null;
}

/** Indices from highest to lowest value (ties broken by index; check distinct first). */
export const rankDesc = (values) => values.map((_, i) => i).sort((a, b) => Number(values[b]) - Number(values[a]) || a - b);

export const allDistinct = (values) => new Set(values.map(String)).size === values.length;

/** The k-th digit (1-based) of a number string. */
export const digitAt = (s, k) => Number(String(s)[k - 1]);

export const digitSum = (s) => [...String(s)].reduce((a, d) => a + Number(d), 0);

/* ------------------------------ word lists ------------------------------ */

/** Long common words to form words from. */
export const SOURCE_WORDS = [
  'EDUCATION', 'IMPORTANT', 'DEPARTMENT', 'INFORMATION', 'TEMPERATURE', 'CONVERSATION', 'PARLIAMENT', 'GOVERNMENT',
  'CHAMPIONSHIP', 'DEMONSTRATION', 'TRANSPORTATION', 'MANAGEMENT', 'CERTIFICATE', 'CONSTRUCTION', 'ENVIRONMENT',
  'OPPORTUNITY', 'COMPETITION', 'INSTRUMENT', 'RESTAURANT', 'NEWSPAPER', 'BREAKFAST', 'MOUNTAINS', 'CHOCOLATE', 'HOSPITAL'
];

/** Common words (4 to 7 letters) offered as candidates. */
export const COMMON_WORDS = [
  'ACTION', 'AUCTION', 'CAUTION', 'NATION', 'NOTICE', 'DONATE', 'COUNT', 'COUNTED', 'TONIC', 'UNITE', 'AUDIO', 'CANOE', 'OCEAN', 'COAT', 'IDEA',
  'TIDE', 'EDIT', 'DIET', 'PAINT', 'POINT', 'PRINT', 'TRAIN', 'PATIENT', 'PATTERN', 'MATTER', 'TIMER', 'PIRATE', 'PARENT', 'MOTOR', 'ROTATE',
  'TOMATO', 'TAMPER', 'PARTY', 'TRUMPET', 'TEMPER', 'METER', 'PETAL', 'PLANET', 'PLANT', 'TEMPLE', 'PARADE', 'DEPART', 'APART', 'TRADE', 'TREAT',
  'DATE', 'FORMAT', 'FAINT', 'FRONT', 'MOTION', 'ORANGE', 'ANGER', 'RANGE', 'GRAIN', 'GIANT', 'INFANT', 'RATION', 'RATIO', 'FIRM', 'FORM', 'NORM',
  'NATURE', 'MATURE', 'PRETTY', 'TRAP', 'TEAM', 'MEAT', 'PURE', 'TRUE', 'PREACH', 'REPEAT', 'TERM', 'TREE', 'VERSION', 'STONE', 'RAISE', 'SAINT',
  'STAIN', 'TOAST', 'SECTION', 'NOVICE', 'VOICE', 'COVER', 'PAIL', 'LIMIT', 'MENTAL', 'PLAIN', 'LEARN', 'ALARM', 'TRAIL', 'PALM', 'LAMP', 'PLATE',
  'METAL', 'LEMON', 'MELON', 'GOVERN', 'MOVE', 'MOVER', 'OVEN', 'NEVER', 'TENOR', 'MONEY', 'ROTTEN', 'MENTOR', 'OMEN', 'MEMO', 'NERVE', 'CHAMP',
  'CHIP', 'SHIP', 'PISTON', 'POISON', 'CHAIN', 'CHINA', 'PIANO', 'SNAP', 'SPICE', 'MOIST', 'SHAMPOO', 'MONSTER', 'STORM', 'DEMON', 'DRONE', 'MODEST',
  'STATION', 'DOMAIN', 'SMART', 'ROAST', 'TRAINED', 'PORTION', 'TRANSIT', 'SPORT', 'STRAP', 'PASTOR', 'PATRON', 'ORPHAN', 'PRISON', 'ROTATION',
  'TORNADO', 'SPRAIN', 'SATIN', 'AGENT', 'MAGNET', 'MEANT', 'MANAGE', 'TEENAGE', 'CERTAIN', 'FACT', 'CRAFT', 'TRACE', 'CREATE', 'IRATE', 'AFFECT',
  'TERRIFIC', 'COUNTRY', 'SUCTION', 'TOUCH', 'COTTON', 'ONION', 'SCOUT', 'MENTION', 'ENTRY', 'MERIT', 'REMIND', 'INVENT', 'EVENT', 'MOTIVE', 'TOPIC',
  'PORT', 'ROUTINE', 'UNITY', 'TUTOR', 'TROOP', 'TEMPT', 'COMET', 'COMPETE', 'POTION', 'PIECE', 'OPTION', 'TITLE', 'MINUTE', 'SUMMIT', 'UNREST',
  'STERN', 'INSERT', 'RESTART', 'SATURN', 'TRUST', 'STARE', 'TASTER', 'TUNER', 'PAPER', 'SWAP', 'WEAPON', 'PAWN', 'SPAWN', 'NEWS', 'PANE', 'SPARE',
  'BREAK', 'FAST', 'BEAST', 'FEAST', 'BAKER', 'STAKE', 'FREAK', 'BRAKE', 'TASK', 'SAFE', 'MOUNT', 'AMOUNT', 'UNIT', 'NUTS', 'STUN', 'COACH', 'LATCH',
  'CLOTH', 'HOTEL', 'ECHO', 'TEACH', 'LOCATE', 'PISTOL', 'SPOIL', 'PILOT', 'PATIO', 'POST', 'SHOT', 'HOST', 'SPLIT', 'HOIST'
];

/** Groups of common words that share a start, for dictionary-order questions. */
export const DICTIONARY_GROUPS = [
  ['PLANT', 'PLANE', 'PLANK', 'PLANET', 'PLAIN', 'PLACE', 'PLATE', 'PLAZA'],
  ['STAMP', 'STAND', 'STAIR', 'STAKE', 'STALL', 'STACK', 'STAGE', 'STAFF'],
  ['CARE', 'CARD', 'CARGO', 'CARPET', 'CARROT', 'CART', 'CARVE', 'CAREER'],
  ['BRAIN', 'BRAKE', 'BRANCH', 'BRAND', 'BRASS', 'BRAVE', 'BREAD', 'BREAK'],
  ['MONEY', 'MONK', 'MONTH', 'MONKEY', 'MONSTER', 'MOOD', 'MOON', 'MORAL'],
  ['TRAIN', 'TRAIL', 'TRACK', 'TRADE', 'TRAP', 'TRASH', 'TRAY', 'TRACE'],
  ['SHORE', 'SHORT', 'SHOOT', 'SHOP', 'SHOW', 'SHOWER', 'SHOULDER', 'SHOE'],
  ['GRAND', 'GRAIN', 'GRAPE', 'GRAPH', 'GRASS', 'GRATE', 'GRAVE', 'GRADE'],
  ['COUNT', 'COUNTRY', 'COUNTER', 'COUPLE', 'COURSE', 'COURT', 'COUSIN', 'COVER'],
  ['PRINT', 'PRINCE', 'PRIZE', 'PRISON', 'PRIME', 'PRICE', 'PRIDE', 'PRIEST'],
  ['MARKET', 'MARK', 'MARBLE', 'MARCH', 'MARGIN', 'MARINE', 'MARRY', 'MARS'],
  ['SPRING', 'SPRAY', 'SPREAD', 'SPRINT', 'SPROUT', 'SPRAIN', 'SPRIG', 'SPRUCE']
];

/** Common words of 6 to 9 letters for letter-pair counting. */
export const PAIR_WORDS = [
  'KITCHEN', 'GARDEN', 'FOREST', 'STUDENT', 'TEACHER', 'MORNING', 'HISTORY', 'MONSOON', 'BRIGHT', 'FIGHTER', 'DISTANCE',
  'PRINTER', 'NUMBERS', 'COUNTER', 'ABSTRACT', 'HOSPITAL', 'SUPREME', 'CHAMPION', 'DOMESTIC', 'FRIENDLY', 'KINGDOM',
  'MACHINE', 'PROJECT', 'QUALITY', 'STRANGE', 'CUSTOMER', 'DEFINITE', 'FASHION', 'JUSTICE', 'LIGHTER', 'MINISTER',
  'NOTEBOOK', 'OVERHEAD', 'PLASTIC', 'REQUEST', 'SCIENCE', 'THINKING', 'UNIFORM', 'VILLAGE', 'WEIGHTS', 'GROUND',
  'BACKGROUND', 'FIRST', 'GHOST', 'HIJACK', 'DEFAULT', 'COMPUTER', 'SHOULDER', 'FAITHFUL', 'POLICE', 'MEDIUM'
];

/** Short common words for word-arrangement sets. */
export const SHORT_WORDS = [
  'CAT', 'DOG', 'SUN', 'MAP', 'BOX', 'FIG', 'ARM', 'HUT', 'KEY', 'BAG', 'PEN', 'CUP', 'JAR', 'NET', 'OWL', 'RAT', 'TOY', 'VAN', 'WEB',
  'ANT', 'BUS', 'COW', 'DEN', 'EGG', 'FAN', 'GUM', 'HEN', 'INK', 'JOY', 'KIT', 'LID', 'MUD', 'NUT', 'OAK', 'PIG', 'RUG', 'SKY', 'TIN',
  'BET', 'AIR', 'ACT', 'BIT', 'DIG', 'FLY', 'GOD', 'HOP', 'ICE', 'LOG', 'MOP', 'NOW', 'OIL', 'PUT', 'ROW', 'SIT', 'TAP', 'USE', 'WIT'
];
