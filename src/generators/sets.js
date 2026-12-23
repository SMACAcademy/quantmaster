/**
 * Question sets: one chart, caselet or puzzle feeding several questions, as in
 * bank and campus papers ("Study the graph and answer questions 21 to 25").
 *
 * A set template is
 *   { id, version, topicId, difficulty, name, shared(rng), stimulus(shared), parts }
 * `shared(rng)` builds the data every question reads (null rejects the seed) and
 * `stimulus(shared)` turns it into what the learner sees: `{ context, chart,
 * table, figure, sources }`. Each part is an ordinary template (see engine.js) whose
 * `pick(shared, rng)`, if given, adds what that question asks about (null
 * rejects the seed); its render gives the question, not the stimulus.
 *
 * Each part becomes a template of its own, id `<set>.<key>`, whose params
 * rebuild the shared data from the seed first. So the parts built with one seed
 * show the same stimulus, a part's id rebuilds it exactly, and the validator
 * checks each part like any other template. `buildSet` finds a seed where every
 * part works.
 *
 * A set whose shared data is slow to build (a bank-size puzzle) sets `cache:
 * true`: the shared data is built once per seed and reused by every part. The
 * random numbers it used are replayed, so a part's question is exactly what it
 * would be without the cache.
 */

import { MAX_ATTEMPTS, SCATTERED_ATTEMPTS, buildInstance, scatter } from './engine.js';

const CACHE_SIZE = 1000;

/** An rng that counts the draws it makes (the same methods as core.createRng, on top of `rng.next`). */
function counting(rng) {
  const tally = { draws: 0 };
  const next = () => {
    tally.draws += 1;
    return rng.next();
  };
  return {
    tally,
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (probability) => next() < probability,
    shuffle(list) {
      const arr = [...list];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
  };
}

/** `set.shared` built once per seed: { shared, draws } kept in insertion order, oldest dropped first. */
function cachedShared(set) {
  const cache = new Map();
  return (rng, seed) => {
    if (seed === undefined) return set.shared(rng);
    let hit = cache.get(seed);
    if (!hit) {
      const tracked = counting(rng);
      hit = { shared: set.shared(tracked), draws: tracked.tally.draws };
      cache.set(seed, hit);
      if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value);
      return hit.shared;
    }
    for (let i = 0; i < hit.draws; i++) rng.next();
    return hit.shared;
  };
}

/** Expands a set template: its parts become templates of their own. */
export function defineSet(set) {
  const sharedFor = set.cache ? cachedShared(set) : (rng) => set.shared(rng);
  const parts = set.parts.map((part, index) => {
    const { key, pick, render, ...own } = part;
    return {
      ...own,
      id: `${set.id}.${key}`,
      version: set.version,
      topicId: set.topicId,
      conceptId: own.conceptId || set.conceptId,
      difficulty: own.difficulty || set.difficulty,
      tags: ['question-set', ...(own.tags || [])],
      setOf: set.id,
      setPart: index,
      ...(set.heavy ? { heavy: true } : {}),
      params(rng, { seed } = {}) {
        const shared = sharedFor(rng, seed);
        if (!shared) return null;
        if (!pick) return shared;
        const extra = pick(shared, rng);
        return extra ? { ...shared, ...extra } : null;
      },
      render(params, helpers) {
        const mine = render.call(this, params, helpers);
        return mine && { ...mine, ...set.stimulus(params) };
      }
    };
  });
  return { ...set, parts };
}

/**
 * Every question of the set for the first seed, from `seed` on, where all parts
 * work; null if none does. Steps forward, then scatters, like `generate`.
 * `asChoice` (4 or 5) shows typed-answer parts as choice questions.
 */
export function buildSet(set, seed, { asChoice = null } = {}) {
  const tryAt = (s) => {
    const questions = [];
    for (const part of set.parts) {
      const { question } = buildInstance(part, s, { asChoice: part.type === 'numerical_input' ? asChoice : null });
      if (!question) return null;
      questions.push(question);
    }
    return questions;
  };
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const questions = tryAt((seed + attempt) >>> 0);
    if (questions) return questions;
  }
  for (let attempt = 0; attempt < SCATTERED_ATTEMPTS; attempt++) {
    const questions = tryAt(scatter(seed, attempt));
    if (questions) return questions;
  }
  return null;
}
