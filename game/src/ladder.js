// Pure word-ladder logic: no DOM, no state. Everything here is testable from
// the word list alone, and the game's rules are exactly these functions.
import { WORDS4 } from './words.js';
import { LEAP_EVERY, WORD_LEN } from './config.js';

const WORD_SET = new Set(WORDS4);

/** True when `word` is a real word in the game's list. */
export function isWord(word) {
  return typeof word === 'string' && word.length === WORD_LEN && WORD_SET.has(word.toLowerCase());
}

/** How many letters differ between two words of the same length. */
export function letterDiff(a, b) {
  let diff = 0;
  for (let i = 0; i < WORD_LEN; i += 1) if (a[i] !== b[i]) diff += 1;
  return diff;
}

/**
 * Whether the step onto rung `stepNumber` (1-based: the first word after the
 * start is rung 1) may change that many letters: normally one, two on a
 * LEAP rung (every 3rd rung).
 */
export function isLeapRung(stepNumber) {
  return stepNumber % LEAP_EVERY === 0;
}

/** The most letters a step onto rung `stepNumber` may change. */
export function maxChange(stepNumber) {
  return isLeapRung(stepNumber) ? 2 : 1;
}

/**
 * Whether `next` is a legal step from `from` onto rung `stepNumber`:
 * a real word, different from `from`, changing at most the allowed letters.
 */
export function isLegalStep(from, next, stepNumber) {
  if (!isWord(next) || next === from) return false;
  return letterDiff(from, next) <= maxChange(stepNumber);
}

/** Why a step is illegal, in words the game shows the player ('' when legal). */
export function stepProblem(from, next, stepNumber) {
  if (next.length !== WORD_LEN) return `A ladder word has ${WORD_LEN} letters.`;
  if (!isWord(next)) return `"${next.toUpperCase()}" is not in the word list.`;
  if (next === from) return 'That is the word you are standing on.';
  const diff = letterDiff(from, next);
  const allowed = maxChange(stepNumber);
  if (diff > allowed) {
    return allowed === 2
      ? `That changes ${diff} letters — a LEAP rung lets you change 2.`
      : `That changes ${diff} letters — change just 1 (2 on a ⚡ LEAP rung).`;
  }
  return '';
}

/**
 * Which positions of `word` already match the target in the same spot.
 * Green letters in the ladder: the one piece of feedback a step gives you.
 */
export function letterMatches(word, target) {
  const matches = [];
  for (let i = 0; i < WORD_LEN; i += 1) matches.push(word[i] === target[i]);
  return matches;
}

/** Shortest path (fewest steps, LEAP rule included) from `start` to `target`, or null. */
export function shortestPath(start, target) {
  if (start === target) return [start];
  const prev = new Map([[start, null]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head += 1) {
    const word = queue[head];
    const stepNumber = pathLength(prev, word) + 1;
    const allowed = maxChange(stepNumber);
    for (const next of neighbours(word, allowed)) {
      if (prev.has(next)) continue;
      prev.set(next, word);
      if (next === target) {
        const path = [target];
        let cur = target;
        while (prev.get(cur) !== null) {
          cur = prev.get(cur);
          path.push(cur);
        }
        return path.reverse();
      }
      queue.push(next);
    }
  }
  return null;
}

function pathLength(prev, word) {
  let n = 0;
  let cur = word;
  while (prev.get(cur) !== null) {
    cur = prev.get(cur);
    n += 1;
  }
  return n;
}

/** All list words within `maxDiff` letters of `word` (1- or 2-letter changes). */
export function neighbours(word, maxDiff) {
  const out = [];
  for (const candidate of WORDS4) {
    if (candidate === word) continue;
    const diff = letterDiff(word, candidate);
    if (diff >= 1 && diff <= maxDiff) out.push(candidate);
  }
  return out;
}
