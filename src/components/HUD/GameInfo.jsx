import { useGameContext } from '../../context/gameContext';
import useSnapshot from '../../hooks/useSnapshot';
import { canCastNuke } from '../../engine/gameReducer';
import { ECONOMY_BALANCE } from '../../utils/economyUtils';
import '../../styles/GameInfo.css';

const IconHeart = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path d="M12 21s-7-4.35-9-6.36C1.09 12.95 2 9.5 5 7.5 7 6 9 7 12 9c3-2 5-3 7-1.5 3 2 3.91 5.45 2 7.14C19 16.65 12 21 12 21z" fill="currentColor" />
  </svg>
);

const IconCoin = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.2" fill="none" />
    <path d="M10.5 9.5h3M10.5 14.5h3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

const IconWave = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path d="M2 12c3-6 6 6 10 0s5 6 10 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
);

const StatLine = ({ label, value, icon: IconComponent }) => (
  <div className="stat-line">
    <div className="stat-label">{label}</div>
    <div className="stat-value"><IconComponent /> <div className="stat-number">{value}</div></div>
  </div>
);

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

const GameInfo = () => {
  const { state } = useGameContext();
  const { health, wave, money, summary, lastSummary } = state;
  const shown = lastSummary ?? summary;

  return (
    <div className="game-info">
      <h3 className="game-info-title">Informacje o grze</h3>

      <div className="player-stats panel-sm">
        <StatLine label="Życie" value={health} icon={IconHeart} />
        <StatLine label="Fala" value={wave} icon={IconWave} />
        <StatLine label="Monety" value={money} icon={IconCoin} />
      </div>

      <div className="skills-section panel-sm" style={{ marginTop: '12px' }}>
        <h4 className="section-subtitle">Umiejętności</h4>
        <NukeButton />
      </div>

      <div className="ledger-section panel-sm" style={{ marginTop: '12px' }}>
        <h4 className="ledger-title">{lastSummary ? `Podsumowanie fali ${wave - 1}` : 'Bieżąca fala'}</h4>
        <div className="ledger-row">
          <span className="ledger-label">Pokonani wrogowie</span>
          <span className="ledger-amount">{shown.kills}</span>
        </div>
        {SUMMARY_ROWS.filter(([key]) => shown[key] > 0).map(([key, label]) => (
          <div key={key} className="ledger-row">
            <span className="ledger-label">{label}</span>
            <span className="ledger-amount ledger-amount--gain">+{shown[key]}</span>
          </div>
        ))}
        {shown.spent > 0 && (
          <div className="ledger-row">
            <span className="ledger-label">Wydatki</span>
            <span className="ledger-amount ledger-amount--cost">-{shown.spent}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default GameInfo;
