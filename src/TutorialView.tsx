import * as React from 'react';
import appStyles from './App.module.scss';
import buttons from './Buttons.module.scss';
import styles from './TutorialView.module.scss';
import { WordGrid } from './WordGrid.tsx';
import { computeHighlights } from './useGame.ts';
import { useTutorial } from './useTutorial.ts';
import { STARTER_LETTERS, type TutorialStatus } from './tutorial.ts';
import { trackEvent } from './analytics.ts';

type Props = {
  /** Leaves the practice round (Skip, or Start today's puzzle once passed). */
  onFinish: () => void;
};

type Mood = { kind: 'step'; number: number } | { kind: 'stuck' } | { kind: 'success' };
type Coaching = { mood: Mood; title: string; message: React.ReactNode };

/** What the coach says at each moment of the practice round: a short title and one line. */
function coaching(status: TutorialStatus, turn: number, canFinishWord: boolean): Coaching {
  const next = <strong>{STARTER_LETTERS[turn]}</strong>;
  if (status.kind === 'passed') {
    return {
      mood: { kind: 'success' },
      title: `You spelled ${status.word}!`,
      message: <>That's <strong>{status.points} points</strong>, one per letter.</>,
    };
  }
  if (status.kind === 'outOfLetters') {
    return { mood: { kind: 'stuck' }, title: 'So close!', message: 'Letters must touch in a row or column.' };
  }
  if (turn === 0) {
    return { mood: { kind: 'step', number: 1 }, title: 'Place your first letter', message: <>Tap any square for the {next}.</> };
  }
  if (turn === 1) {
    return {
      mood: { kind: 'step', number: 2 },
      title: 'Words read across or down',
      message: <>Place the {next} next to the {STARTER_LETTERS[0]}.</>,
    };
  }
  if (canFinishWord) {
    return turn === 2
      ? { mood: { kind: 'step', number: 3 }, title: 'Finish the word', message: <>Place the {next} to spell {STARTER_LETTERS.slice(0, 3).join('')}.</> }
      : { mood: { kind: 'step', number: 4 }, title: 'One more letter', message: <>Place the {next} to finish a word.</> };
  }
  return { mood: { kind: 'stuck' }, title: 'Not a word yet', message: 'Tap undo to move your last letter.' };
}

function CoachBadge({ mood }: { mood: Mood }) {
  if (mood.kind === 'step') return <span className={`${styles.badge} ${styles.badgeStep}`}>{mood.number}</span>;
  if (mood.kind === 'success') {
    return (
      <span className={`${styles.badge} ${styles.badgeSuccess}`} aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className={`${styles.badge} ${styles.badgeStuck}`} aria-hidden="true">
      <UndoIcon />
    </span>
  );
}

function UndoIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M2 6H9a3 3 0 010 6H7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 3L2 6l3 3" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The interactive practice round: a coach card walks the player through spelling one word on the real
 * game grid, then hands over to today's puzzle.
 */
export function TutorialView({ onFinish }: Props) {
  const tutorial = useTutorial();
  const { status, turn } = tutorial;
  const coach = coaching(status, turn, tutorial.canFinishWord);
  const isSuccess = coach.mood.kind === 'success';
  const { highlightedCells, rightConnectorCells, bottomConnectorCells } = React.useMemo(
    () => computeHighlights(tutorial.rowMatches, tutorial.columnMatches),
    [tutorial.rowMatches, tutorial.columnMatches]
  );
  const rowScores = tutorial.rowMatches.map(m => m.word.length);
  const columnScores = tutorial.columnMatches.map(m => m.word.length);

  React.useEffect(() => {
    if (status.kind === 'passed') trackEvent('tutorial_passed');
  }, [status.kind]);

  return (
    <div className={styles.overlay}>
      <header className={appStyles.banner}>
        <span>five<span className={appStyles.bannerBy}>by</span>five</span>
        {/* Hidden rather than removed once passed, so the banner keeps its height. */}
        <button
          className={appStyles.viewBestButton}
          onClick={onFinish}
          aria-label="Skip practice round"
          style={status.kind === 'passed' ? { visibility: 'hidden' } : undefined}
        >
          Skip
        </button>
      </header>

      <div className={styles.area}>
        <div className={styles.column}>
          <div className={`${styles.coach} ${isSuccess ? styles.coachSuccess : ''}`} aria-live="polite">
            <CoachBadge mood={coach.mood} />
            <div key={coach.title} className={styles.coachText}>
              <span className={styles.coachTitle}>{coach.title}</span>
              <span className={styles.coachMessage}>{coach.message}</span>
            </div>
          </div>

          {/* The game column normally centres itself in the game area; here the parent column does. */}
          <div className={appStyles.gameContainer} style={{ top: 'auto', transform: 'none' }}>
            <div className={appStyles.characterPreview}>
              {status.kind === 'playing' && (
                <button
                  className={appStyles.undoButton}
                  onClick={tutorial.undo}
                  disabled={!tutorial.canUndo}
                  aria-label="Undo last placement"
                >
                  <UndoIcon />
                </button>
              )}
              <div
                key={status.kind === 'playing' ? turn : 'final'}
                className={`${appStyles.mainLetter}${status.kind !== 'playing' ? ` ${appStyles.finalScore}` : ''}`}
              >
                {status.kind === 'playing' ? tutorial.currentLetter : `Score: ${status.kind === 'passed' ? status.points : 0}`}
              </div>
              {status.kind === 'playing' && (
                <div className={appStyles.nextLetters}>
                  <span>{tutorial.upcoming[0]}</span>
                  <span>{tutorial.upcoming[1]}</span>
                </div>
              )}
            </div>
            <WordGrid
              letters={tutorial.boxes}
              highlightedCells={highlightedCells}
              rightConnectorCells={rightConnectorCells}
              bottomConnectorCells={bottomConnectorCells}
              hintedCells={tutorial.hints}
              onCellClick={status.kind === 'playing' ? tutorial.place : undefined}
            />
            <div className={appStyles.rowScores}>
              {rowScores.map((score, i) => (
                <div className={`${appStyles.score}${score > 0 ? ` ${appStyles.scoreActive}` : ''}`} key={i}>{score}</div>
              ))}
            </div>
            <div className={appStyles.columnScores}>
              {columnScores.map((score, i) => (
                <div className={`${appStyles.score}${score > 0 ? ` ${appStyles.scoreActive}` : ''}`} key={i}>{score}</div>
              ))}
            </div>
          </div>

          {/* Reserved even while playing, so nothing moves when the button appears. */}
          <div className={styles.actions}>
            {status.kind === 'passed' && (
              <button className={`${buttons.primary} ${styles.actionIn}`} onClick={onFinish}>
                Start today's puzzle
              </button>
            )}
            {status.kind === 'outOfLetters' && (
              <button className={`${buttons.primary} ${styles.actionIn}`} onClick={tutorial.reset}>
                Try again
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
