/**
 * Teacher mode codes: everything a batch needs travels in links and short
 * codes, so no server is involved.
 *
 * A **paper code** is the whole paper: its clock, marking and sections, and the
 * ids of its questions. Question ids never change (generated ones rebuild from
 * their id), so every student who opens the link gets the same paper, even if
 * the site is updated meanwhile. It is JSON, deflated and written in base64url,
 * and goes in a link: `#/batch/<paper code>`.
 *
 * A **score code** is what a student sends back: which paper, their name, how
 * long they took, and for each question whether it was right, wrong or left.
 * The teacher's device works out the marks from that. It ends in a checksum, so
 * a code mangled in copying is refused instead of being misread. It is written
 * in Crockford base32 (no I, L, O or U), so it survives being read aloud or
 * typed; the dashes are only for reading and may be left out.
 *
 * Nothing here is secret or signed: a student who wanted to could make up a
 * score code. Teachers are told so.
 */

import { hashString } from '../utils/format.js';

export const PAPER_VERSION = 1;
export const SCORE_PREFIX = 'QM';
const SCORE_VERSION = 1;
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const MAX_NAME_BYTES = 40;
export const MAX_QUESTIONS = 255;

/* ------------------------------ bytes and text ------------------------------ */

function toBase64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text) {
  const clean = String(text).replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(clean + '='.repeat((4 - (clean.length % 4)) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function pipe(bytes, stream) {
  const response = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await response.arrayBuffer());
}

function toBase32(bytes) {
  let out = '';
  let buffer = 0;
  let bits = 0;
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(buffer >>> (bits - 5)) & 31];
      bits -= 5;
    }
    buffer &= (1 << bits) - 1;
  }
  if (bits) out += ALPHABET[(buffer << (5 - bits)) & 31];
  return out;
}

/** Read Crockford base32, forgiving the usual slips: lower case, I and L for 1, O for 0. */
function fromBase32(text) {
  const clean = String(text).toUpperCase().replace(/[IL]/g, '1').replace(/O/g, '0');
  const bytes = [];
  let buffer = 0;
  let bits = 0;
  for (const char of clean) {
    const value = ALPHABET.indexOf(char);
    if (value < 0) return null;
    buffer = (buffer << 5) | value;
    bits += 5;
    if (bits >= 8) {
      bytes.push((buffer >>> (bits - 8)) & 255);
      bits -= 8;
    }
    buffer &= (1 << bits) - 1;
  }
  return Uint8Array.from(bytes);
}

/** CRC-16/CCITT: catches every one- or two-character slip in a code. */
function crc16(bytes) {
  let crc = 0xffff;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc;
}

/* ------------------------------ paper codes ------------------------------ */

/**
 * A paper as plain data:
 *   { title, name, minutes, marks, lockedSections, optionCount,
 *     sections: [{ label, minutes?, marks?, ids: [question ids] }] }
 * `name`, `minutes`, `marks` and `lockedSections` are the exam pattern's; a
 * section keeps its own clock (locked papers) and marking (GATE) when it has them.
 */
export async function encodePaper(paper) {
  const compact = {
    v: PAPER_VERSION,
    t: paper.title || '',
    n: paper.name,
    m: paper.minutes,
    k: paper.marks,
    ...(paper.lockedSections ? { l: 1 } : {}),
    ...(paper.optionCount ? { o: paper.optionCount } : {}),
    s: paper.sections.map((s) => ({ l: s.label, ...(s.minutes ? { m: s.minutes } : {}), ...(s.marks ? { k: s.marks } : {}), q: s.ids }))
  };
  const bytes = await pipe(new TextEncoder().encode(JSON.stringify(compact)), new CompressionStream('deflate-raw'));
  return toBase64Url(bytes);
}

/** The paper in a paper code, or null when the code is damaged or not a paper. */
export async function decodePaper(code) {
  try {
    const bytes = await pipe(fromBase64Url(String(code).trim()), new DecompressionStream('deflate-raw'));
    const c = JSON.parse(new TextDecoder().decode(bytes));
    const sections = (c.s || []).map((s) => ({ label: String(s.l), minutes: s.m || null, marks: s.k || null, ids: (s.q || []).map(String) }));
    const count = sections.reduce((n, s) => n + s.ids.length, 0);
    const marksOk = (k) => k && Number.isFinite(k.correct) && Number.isFinite(k.wrong ?? 0);
    if (c.v !== PAPER_VERSION || !c.n || !(c.m > 0) || !marksOk(c.k) || !sections.length || !count || count > MAX_QUESTIONS) return null;
    if (sections.some((s) => !s.ids.length || (s.marks && !marksOk(s.marks)) || (c.l && !(s.minutes > 0)))) return null;
    return { title: String(c.t || ''), name: String(c.n), minutes: c.m, marks: c.k, lockedSections: Boolean(c.l), optionCount: c.o || null, sections };
  } catch (_) {
    return null;
  }
}

/** Every question id of a paper, in paper order. */
export const paperIds = (paper) => paper.sections.flatMap((s) => s.ids);

/**
 * A number that names one paper: the same questions in the same order with
 * the same clock and marking. Score codes carry it, so a code from another
 * paper is never mixed into a batch.
 */
export function paperFingerprint(paper) {
  const shape = [paper.minutes, paper.marks, paper.lockedSections, paper.sections.map((s) => [s.label, s.minutes, s.marks, s.ids])];
  return hashString(JSON.stringify(shape));
}

/** The fingerprint as seven characters, shown to teachers and students as the paper's name: P-7K2Q9XA. */
export function paperId(fingerprint) {
  let out = '';
  let n = fingerprint >>> 0;
  for (let i = 0; i < 7; i++) {
    out = ALPHABET[n % 32] + out;
    n = Math.floor(n / 32);
  }
  return `P-${out}`;
}

/* ------------------------------ score codes ------------------------------ */

const STATUS_BITS = { unanswered: 0, correct: 1, wrong: 2 };
const STATUS_OF = ['unanswered', 'correct', 'wrong'];

/**
 * A student's result as a short code.
 * @param {{ fingerprint: number, name: string, usedSeconds: number, statuses: string[] }} result
 *   statuses: 'correct', 'wrong' or 'unanswered' for each question, in paper order.
 */
export function encodeScore({ fingerprint, name, usedSeconds, statuses }) {
  if (statuses.length > MAX_QUESTIONS) throw new Error('Too many questions for a score code');
  const nameBytes = trimName(name);
  const packed = new Uint8Array(Math.ceil(statuses.length / 4));
  statuses.forEach((status, i) => {
    packed[i >> 2] |= (STATUS_BITS[status] ?? 0) << (6 - 2 * (i & 3));
  });
  const seconds = Math.max(0, Math.min(65535, Math.round(usedSeconds)));
  const body = [
    SCORE_VERSION,
    (fingerprint >>> 24) & 255,
    (fingerprint >>> 16) & 255,
    (fingerprint >>> 8) & 255,
    fingerprint & 255,
    seconds >> 8,
    seconds & 255,
    statuses.length,
    ...packed,
    nameBytes.length,
    ...nameBytes
  ];
  const crc = crc16(body);
  const text = toBase32(Uint8Array.from([...body, crc >> 8, crc & 255]));
  return `${SCORE_PREFIX}-${text.match(/.{1,5}/g).join('-')}`;
}

/** A name cut to MAX_NAME_BYTES of UTF-8 without splitting a character. */
function trimName(name) {
  const encoder = new TextEncoder();
  let text = String(name || '').trim().replace(/\s+/g, ' ');
  while (encoder.encode(text).length > MAX_NAME_BYTES) text = Array.from(text).slice(0, -1).join('');
  return encoder.encode(text);
}

/**
 * Reads a score code. Returns { fingerprint, name, usedSeconds, statuses, code }
 * or null when it is not a score code or a character was lost or changed.
 */
export function decodeScore(raw) {
  const match = new RegExp(`^${SCORE_PREFIX}[-\\s]*([0-9A-Za-z][0-9A-Za-z\\s-]*)$`, 'i').exec(String(raw || '').trim());
  if (!match) return null;
  const bytes = fromBase32(match[1].replace(/[\s-]/g, ''));
  if (!bytes || bytes.length < 12) return null;
  const body = bytes.slice(0, -2);
  if (crc16(body) !== ((bytes[bytes.length - 2] << 8) | bytes[bytes.length - 1])) return null;
  if (body[0] !== SCORE_VERSION) return null;
  const fingerprint = ((body[1] << 24) | (body[2] << 16) | (body[3] << 8) | body[4]) >>> 0;
  const usedSeconds = (body[5] << 8) | body[6];
  const count = body[7];
  const packedLength = Math.ceil(count / 4);
  const nameLength = body[8 + packedLength];
  if (nameLength === undefined || body.length !== 9 + packedLength + nameLength) return null;
  const statuses = Array.from({ length: count }, (_, i) => STATUS_OF[(body[8 + (i >> 2)] >> (6 - 2 * (i & 3))) & 3] ?? null);
  if (statuses.includes(null)) return null;
  let name;
  try {
    name = new TextDecoder('utf-8', { fatal: true }).decode(body.slice(9 + packedLength));
  } catch (_) {
    return null;
  }
  return { fingerprint, name, usedSeconds, statuses, code: encodeScore({ fingerprint, name, usedSeconds, statuses }) };
}

/**
 * Every score code in a block of text, such as a whole WhatsApp chat pasted in:
 * { codes: [decoded], broken: [text of codes that failed their checksum] }.
 * A code may be split by spaces or line breaks where it was wrapped.
 */
export function findScoreCodes(text) {
  const codes = [];
  const broken = [];
  const source = String(text || '');
  const starts = [...source.matchAll(new RegExp(`\\b${SCORE_PREFIX}[-\\s]`, 'gi'))].map((m) => m.index);
  starts.forEach((start, i) => {
    // Each code runs at most to the next one. A pasted chat puts the next
    // line's words after a code, so try the longest run that reads as a code,
    // then shorter ones.
    const chunk = source.slice(start, starts[i + 1] ?? source.length);
    const found = /^[0-9A-Za-z]+(?:[-\s]{1,3}[0-9A-Za-z]{1,80})*/.exec(chunk)[0];
    const parts = found.split(/(?=[-\s])/);
    let decoded = null;
    for (let end = parts.length; end > 1 && !decoded; end--) decoded = decodeScore(parts.slice(0, end).join(''));
    if (decoded) codes.push(decoded);
    else if (found.replace(/[-\s]/g, '').length >= 12) broken.push(found.trim().slice(0, 80));
  });
  return { codes, broken };
}
