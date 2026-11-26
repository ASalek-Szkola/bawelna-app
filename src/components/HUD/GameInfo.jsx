import { useGameContext } from '../../context/gameContext';
import useSnapshot from '../../hooks/useSnapshot';
import { canCastNuke } from '../../engine/gameReducer';
import { ECONOMY_BALANCE } from '../../utils/economyUtils';
import '../../styles/GameInfo.css';

// Same 24 px grid and 2 px stroke as the header icons.
const IconHeart = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />
  </svg>
);

const IconCoin = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="8" />
    <path d="M9.5 10h5M9.5 14h5" />
  </svg>
);

/** Money and health as two chips for the top bar. */
export const PlayerStats = () => {
  const { state } = useGameContext();
  return (
    <div className="player-stats" aria-label="Stan gracza">
      <div className="stat-chip stat-chip--money">
        <IconCoin />
        <span className="stat-number num">{state.money}</span>
        <span className="stat-unit">monet</span>
      </div>
      <div className="stat-chip stat-chip--health">
        <IconHeart />
        <span className="stat-number num">{state.health}</span>
        <span className="stat-unit">życia</span>
      </div>
    </div>
  );
};

const SUMMARY_ROWS = [
  ['killReward', 'Eliminacje wrogów'],
  ['waveReward', 'Nagroda za falę'],
  ['farm', 'Dochód farm'],
  ['quizBonus', 'Bonus quizu'],
  ['refunded', 'Sprzedaż wież'],
];

// Subscribes to the game clock for the countdown; the rest of the panel does not re-render per frame.
const NukeButton = () => {
  const { state, actions } = useGameContext();
  const { clock } = useSnapshot();
  const cooldownSeconds = Math.max(0, Math.ceil((state.nukeReadyAt - clock) / 1000));
  return (
    <button
      className="nuke-btn"
      onClick={actions.castNuke}
      disabled={!canCastNuke(state, clock)}
      title={`Zadaje ${ECONOMY_BALANCE.nukeDamage} obrażeń wszystkim wrogom na planszy`}
    >
      Bomba ({ECONOMY_BALANCE.nukeCost}) {cooldownSeconds > 0 ? `[${cooldownSeconds}s]` : ''}
    </button>
  );
};

/** Bomb and the money ledger for the side panel. */
const GameInfo = () => {
  const { state } = useGameContext();
  const { wave, summary, lastSummary } = state;
  const shown = lastSummary ?? summary;
  const hasLedger = shown.kills > 0 || shown.spent > 0 || SUMMARY_ROWS.some(([key]) => shown[key] > 0);

  return (
    <div className="game-info">
      <section className="side-block skills-section" aria-labelledby="skills-title">
        <h3 id="skills-title" className="side-title">Umiejętności</h3>
        <NukeButton />
      </section>

      {hasLedger && (
        <section className="side-block ledger-section" aria-labelledby="ledger-title">
          <h3 id="ledger-title" className="side-title">Bilans fali {lastSummary ? wave - 1 : wave}</h3>
          <div className="ledger-row">
            <span className="ledger-label">Pokonani wrogowie</span>
            <span className="ledger-amount num">{shown.kills}</span>
          </div>
          {SUMMARY_ROWS.filter(([key]) => shown[key] > 0).map(([key, label]) => (
            <div key={key} className="ledger-row">
              <span className="ledger-label">{label}</span>
              <span className="ledger-amount ledger-amount--gain num">+{shown[key]}</span>
            </div>
          ))}
          {shown.spent > 0 && (
            <div className="ledger-row">
              <span className="ledger-label">Wydatki</span>
              <span className="ledger-amount ledger-amount--cost num">−{shown.spent}</span>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default GameInfo;
