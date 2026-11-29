import styles from './GridCell.module.scss';

type Props = {
  letter: string;
  isHighlighted: boolean;
  isHinted?: boolean;
  hasRightConnector: boolean;
  hasBottomConnector: boolean;
  hasLeftConnector: boolean;
  hasTopConnector: boolean;
  onClick: () => void;
};

export function GridCell({ letter, isHighlighted, isHinted = false, hasRightConnector, hasBottomConnector, hasLeftConnector, hasTopConnector, onClick }: Props) {
  return (
    <div
      className={[
        styles.boxContainer,
        hasRightConnector ? styles.rightConnected : '',
        hasBottomConnector ? styles.bottomConnected : '',
        hasLeftConnector ? styles.leftConnected : '',
        hasTopConnector ? styles.topConnected : '',
      ].filter(Boolean).join(' ')}
    >
      <button
        onClick={onClick}
        disabled={letter !== '_'}
        className={[styles.box, isHighlighted ? styles.boxHighlighted : '', isHinted ? styles.boxHinted : ''].filter(Boolean).join(' ')}
      >
        {letter === '_' ? '' : letter}
      </button>
    </div>
  );
}
