// Rules for the first-run practice round, mirroring `TutorialGame` in the iOS app: a few letters on an
// empty board, passed as soon as any row or column spells a word. Pure and synchronous once the word
// list is loaded, so the view can recompute everything on each move.

import type { WordMatch } from './App.utils.ts';

/** C, A, T makes CAT; the S leaves room for CATS, CAST, ACTS or a second try. */
export const STARTER_LETTERS = ['C', 'A', 'T', 'S'];

export const EMPTY = '_';
const SIZE = 5;

export type TutorialStatus =
  | { kind: 'playing' }
  | { kind: 'passed'; word: string; points: number }
  | { kind: 'outOfLetters' };

function longestMatch(line: string, words: Set<string>): WordMatch {
  let best: WordMatch = { word: '', start: 0 };
  for (let i = 0; i < line.length; i++) {
    for (let j = i + 1; j <= line.length; j++) {
      const substring = line.slice(i, j);
      // A gap can't be part of a word, so stop extending once we hit one.
      if (substring.includes(EMPTY)) break;
      if (substring.length > best.word.length && words.has(substring.toLowerCase())) {
        best = { word: substring, start: i };
      }
    }
  }
  return best;
}

export function scoreBoard(boxes: string[], words: Set<string>): [WordMatch[], WordMatch[]] {
  const rows = Array.from({ length: SIZE }, (_, r) => boxes.slice(r * SIZE, r * SIZE + SIZE).join(''));
  const columns = Array.from({ length: SIZE }, (_, c) => boxes.filter((_, i) => i % SIZE === c).join(''));
  return [rows.map(r => longestMatch(r, words)), columns.map(c => longestMatch(c, words))];
}

export function tutorialStatus(rowMatches: WordMatch[], columnMatches: WordMatch[], turn: number): TutorialStatus {
  const all = [...rowMatches, ...columnMatches];
  const best = all.reduce((a, b) => (b.word.length > a.word.length ? b : a), { word: '', start: 0 });
  if (best.word) {
    return { kind: 'passed', word: best.word, points: all.reduce((sum, m) => sum + m.word.length, 0) };
  }
  return turn >= STARTER_LETTERS.length ? { kind: 'outOfLetters' } : { kind: 'playing' };
}

/** Empty cells where `letter` would complete a word. */
export function winningCells(boxes: string[], letter: string, words: Set<string>): Set<number> {
  const result = new Set<number>();
  boxes.forEach((box, index) => {
    if (box !== EMPTY) return;
    const next = [...boxes];
    next[index] = letter;
    const [rows, cols] = scoreBoard(next, words);
    if ([...rows, ...cols].some(m => m.word)) result.add(index);
  });
  return result;
}

type Direction = 'across' | 'down';

/** The neighbouring cell in `direction` (`delta` = 1 forward, -1 back), or null off the board. */
function step(index: number, direction: Direction, delta: number): number | null {
  const row = Math.floor(index / SIZE);
  const column = index % SIZE;
  if (direction === 'across') {
    const next = column + delta;
    return next >= 0 && next < SIZE ? row * SIZE + next : null;
  }
  const next = row + delta;
  return next >= 0 && next < SIZE ? next * SIZE + column : null;
}

/** The unbroken line of placed letters through `index`, in reading order. */
function run(boxes: string[], index: number, direction: Direction): number[] {
  let start = index;
  for (let p = step(start, direction, -1); p !== null && boxes[p] !== EMPTY; p = step(start, direction, -1)) start = p;
  const cells = [start];
  for (let n = step(start, direction, 1); n !== null && boxes[n] !== EMPTY; n = step(n, direction, 1)) cells.push(n);
  return cells;
}

/**
 * Where to point the player next: the cells that finish a word if there are any. Otherwise, while more
 * letters are to come, cells that line the next letter up with the last one: continuing a run across or
 * down if there is one, else just right of or below the last letter.
 */
export function suggestedCells(boxes: string[], history: number[], words: Set<string>): Set<number> {
  const turn = history.length;
  const last = history[history.length - 1];
  if (last === undefined || turn >= STARTER_LETTERS.length) return new Set();

  const winning = winningCells(boxes, STARTER_LETTERS[turn], words);
  if (winning.size > 0) return winning;
  if (turn >= STARTER_LETTERS.length - 1) return new Set();

  const directions: Direction[] = ['across', 'down'];
  const runs = directions.filter(d => run(boxes, last, d).length > 1);
  const suggestions = new Set<number>();
  for (const direction of runs.length > 0 ? runs : directions) {
    const cells = run(boxes, last, direction);
    // Prefer extending past the end (reading order), else in front of the start.
    const after = step(cells[cells.length - 1], direction, 1);
    const before = step(cells[0], direction, -1);
    if (after !== null && boxes[after] === EMPTY) suggestions.add(after);
    else if (before !== null && boxes[before] === EMPTY) suggestions.add(before);
  }
  return suggestions;
}
