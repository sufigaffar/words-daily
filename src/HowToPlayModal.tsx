import * as React from 'react';
import styles from './HowToPlayModal.module.scss';
import buttons from './Buttons.module.scss';
import { trackEvent } from './analytics.ts';

type Props = {
  /** First visit leads into the practice round; later visits lead back to the game. */
  isFirstRun: boolean;
  onPlay: () => void;
  onPractice: () => void;
};

type CellStyle = 'empty' | 'filled' | 'word' | 'slot';

function MiniCell({ letter = '', kind, small = false }: { letter?: string; kind: CellStyle; small?: boolean }) {
  return (
    <div className={[styles.miniCell, styles[kind], small ? styles.small : ''].filter(Boolean).join(' ')}>{letter}</div>
  );
}

/** Step 1: the current letter, with the next two queued beside it. */
function MiniPreview() {
  return (
    <div className={styles.miniPreview}>
      <div className={styles.miniCurrent}>E</div>
      <span className={`${styles.miniChip} ${styles.miniChipNext}`}>N</span>
      <span className={styles.miniChip}>D</span>
    </div>
  );
}

/** Step 2: a few letters on a small grid, with a dashed slot where the next one could go. */
function MiniPlacement() {
  const cells: [string, CellStyle][] = [
    ['', 'empty'], ['', 'empty'], ['D', 'filled'], ['', 'empty'],
    ['S', 'filled'], ['', 'slot'], ['N', 'filled'], ['', 'empty'],
  ];
  return (
    <div className={styles.miniPlacement}>
      {cells.map(([letter, kind], i) => <MiniCell key={i} letter={letter} kind={kind} />)}
    </div>
  );
}

/**
 * Step 3: PLAY across the top row and PEN down the first column, sharing the P, each with the score
 * disc that sits at the end of its row or column in the real game.
 */
function MiniScoring() {
  const rows = ['PLAY', 'E', 'N'];
  return (
    <div className={styles.miniScoring}>
      {rows.map((row, r) => (
        <React.Fragment key={r}>
          {Array.from({ length: 4 }, (_, c) => (
            <MiniCell key={c} letter={row[c] ?? ''} kind={row[c] ? 'word' : 'empty'} small />
          ))}
          {r === 0 ? <span className={styles.miniDisc}>4</span> : <span />}
        </React.Fragment>
      ))}
      <span className={styles.miniDisc}>3</span>
    </div>
  );
}

function StepCard({ number, title, detail, children }: { number: number; title: string; detail: string; children: React.ReactNode }) {
  return (
    <div className={styles.step}>
      <div className={styles.stepText}>
        <span className={styles.stepNumber} aria-hidden="true">{number}</span>
        <span className={styles.stepTitle}>{title}</span>
        <span className={styles.stepDetail}>{detail}</span>
      </div>
      <div className={styles.stepArt} aria-hidden="true">{children}</div>
    </div>
  );
}

/** The rules explainer: three illustrated steps, then the practice round (first visit) or the game. */
export function HowToPlayModal({ isFirstRun, onPlay, onPractice }: Props) {
  const play = () => { trackEvent('play_clicked'); onPlay(); };
  const practice = () => { trackEvent('tutorial_started'); onPractice(); };

  return (
    <div className={styles.overlay}>
      <header className={styles.banner}>
        <span>five<span className={styles.bannerBy}>by</span>five</span>
      </header>
      <div className={styles.page}>
        <div className={styles.scrollContent}>
          <div className={styles.steps}>
            <div className={styles.header}>
              <h1 className={styles.heading}>How to play</h1>
              <p className={styles.subheading}>Make as many words as you can from 25 letters.</p>
            </div>
            <StepCard number={1} title="One letter at a time" detail="See the next two coming.">
              <MiniPreview />
            </StepCard>
            <StepCard number={2} title="Place it anywhere" detail="Undo your last move once.">
              <MiniPlacement />
            </StepCard>
            <StepCard number={3} title="Spell across and down" detail="Rows and columns score.">
              <MiniScoring />
            </StepCard>
          </div>
        </div>

        <div className={styles.buttons}>
          {isFirstRun ? (
            <>
              <button className={buttons.primary} onClick={practice}>Try a practice round</button>
              <button className={buttons.secondary} onClick={play}>Skip to today's puzzle</button>
            </>
          ) : (
            <>
              <button className={buttons.primary} onClick={play}>Play</button>
              <button className={buttons.secondary} onClick={practice}>Practice round</button>
            </>
          )}
          <a className={styles.privacy} href="/privacy/">Privacy policy</a>
        </div>
      </div>
    </div>
  );
}
