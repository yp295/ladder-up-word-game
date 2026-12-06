// The word-ladder rules, with no drawing and no browser in it: how far
// apart two words are, whether a typed word is a legal step, and the
// shortest path between two words (breadth-first search over the word
// list), which is what a hint shows.

import { WORD_SET } from './words.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** How many positions hold different letters; -1 when lengths differ. */
export function diffCount(a, b) {
  if (a.length !== b.length) return -1;
  let count = 0;
  for (let index = 0; index < a.length; index += 1) {
    if (a[index] !== b[index]) count += 1;
  }
  return count;
}

/**
 * Check a typed word against the word the player stands on. Returns
 * { ok: true } for a legal step, or { ok: false, reason } naming why
 * the step fails, in words the player can act on.
 */
export function checkStep(current, typed) {
  const word = typed.trim().toUpperCase();
  if (word.length === 0) return { ok: false, reason: 'Type a word first.' };
  if (word.length !== current.length) {
    return { ok: false, reason: `That word is ${word.length} letters — this ladder needs ${current.length}.` };
  }
  if (word === current) return { ok: false, reason: 'That is the word you are standing on.' };
  if (!WORD_SET.has(word)) return { ok: false, reason: `"${word}" is not in the word list.` };
  const diff = diffCount(current, word);
  if (diff !== 1) {
    return { ok: false, reason: `Change exactly ONE letter — "${word}" changes ${diff}.` };
  }
  return { ok: true, word };
}

/** Every word one letter away from `word` that the list knows. */
function neighbours(word) {
  const out = [];
  for (let at = 0; at < word.length; at += 1) {
    for (let letter = 0; letter < ALPHABET.length; letter += 1) {
      if (ALPHABET[letter] === word[at]) continue;
      const next = word.slice(0, at) + ALPHABET[letter] + word.slice(at + 1);
      if (WORD_SET.has(next)) out.push(next);
    }
  }
  return out;
}

/**
 * The shortest path from `from` to `to`, as a list of words starting
 * with `from` and ending with `to`, or null when no path exists.
 * Breadth-first, so the first path found is the shortest one.
 */
export function shortestPath(from, to) {
  if (from.length !== to.length) return null;
  if (from === to) return [from];
  const cameFrom = new Map([[from, null]]);
  const queue = [from];
  while (queue.length > 0) {
    const word = queue.shift();
    for (const next of neighbours(word)) {
      if (cameFrom.has(next)) continue;
      cameFrom.set(next, word);
      if (next === to) {
        const path = [to];
        let step = word;
        while (step !== null) {
          path.unshift(step);
          step = cameFrom.get(step);
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

/**
 * The next word on the shortest path from `current` to `target`, or
 * null when the target cannot be reached from here.
 */
export function nextHint(current, target) {
  const path = shortestPath(current, target);
  if (path === null || path.length < 2) return null;
  return path[1];
}
