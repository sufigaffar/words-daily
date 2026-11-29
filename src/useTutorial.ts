import * as React from 'react';
import { loadWordList, type WordMatch } from './App.utils.ts';
import {
  EMPTY,
  STARTER_LETTERS,
  scoreBoard,
  suggestedCells,
  tutorialStatus,
  winningCells,
} from './tutorial.ts';

const NO_MATCHES: WordMatch[] = Array(5).fill({ word: '', start: 0 });
const EMPTY_BOARD: string[] = Array(25).fill(EMPTY);

/** State for the practice round. Nothing is saved: leaving and coming back starts fresh. */
export function useTutorial() {
  const [words, setWords] = React.useState<Set<string> | null>(null);
  const [boxes, setBoxes] = React.useState<string[]>(EMPTY_BOARD);
  const [history, setHistory] = React.useState<number[]>([]);

  React.useEffect(() => {
    loadWordList().then(setWords);
  }, []);

  const [rowMatches, columnMatches] = React.useMemo(
    () => (words ? scoreBoard(boxes, words) : [NO_MATCHES, NO_MATCHES]),
    [boxes, words]
  );

  const turn = history.length;
  const status = tutorialStatus(rowMatches, columnMatches, turn);
  const isPlaying = status.kind === 'playing';
  const currentLetter = isPlaying ? STARTER_LETTERS[turn] : null;

  const hints = React.useMemo(
    () => (words && isPlaying ? suggestedCells(boxes, history, words) : new Set<number>()),
    [boxes, history, words, isPlaying]
  );
  const canFinishWord = React.useMemo(
    () => (words && currentLetter ? winningCells(boxes, currentLetter, words).size > 0 : false),
    [boxes, currentLetter, words]
  );

  const place = (index: number) => {
    if (!currentLetter || boxes[index] !== EMPTY) return;
    setBoxes(b => b.map((box, i) => (i === index ? currentLetter : box)));
    setHistory(h => [...h, index]);
  };

  const undo = () => {
    const last = history[history.length - 1];
    if (last === undefined || !isPlaying) return;
    setBoxes(b => b.map((box, i) => (i === last ? EMPTY : box)));
    setHistory(h => h.slice(0, -1));
  };

  const reset = () => {
    setBoxes(EMPTY_BOARD);
    setHistory([]);
  };

  return {
    boxes,
    rowMatches,
    columnMatches,
    turn,
    status,
    currentLetter,
    upcoming: STARTER_LETTERS.slice(turn + 1, turn + 3),
    hints,
    canFinishWord,
    canUndo: isPlaying && turn > 0,
    place,
    undo,
    reset,
  };
}
