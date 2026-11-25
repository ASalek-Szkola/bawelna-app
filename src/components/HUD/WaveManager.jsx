import { useGameContext } from '../../context/gameContext';
import useSnapshot from '../../hooks/useSnapshot';
import { PHASE, farmIncome as getFarmIncome } from '../../engine/gameReducer';
import enemyConfig from '../../config/enemyConfig.json';
import { FINAL_WAVE } from '../../config/gameConstants';
import { resolveSprite } from '../../utils/assetUtils';
import '../../styles/WaveManager.css';

const WaveComposition = ({ label, waveData, secondary = false }) => {
  const groups = waveData?.enemies ?? [];
  const toughness = waveData?.healthScale ?? 1;
  return (
    <div className={`wave-upcoming${secondary ? ' wave-upcoming--secondary' : ''}`}>
      <div className="upcoming-label">
        {label}
        {toughness >= 1.1 && <span className="toughness" title="Wrogowie mają więcej życia niż zwykle"> wytrzymałość ×{toughness.toFixed(1)}</span>}
      </div>
      <div className="upcoming-list">
        {groups.map(({ type, count }) => (
          <div key={type} className="enemy-tile" title={enemyConfig[type]?.name ?? type}>
            <img src={resolveSprite(enemyConfig[type]?.image)} alt={enemyConfig[type]?.name ?? type} className="enemy-img" />
            <span className="enemy-count">×{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Only this part needs per-frame updates.
const WaveProgress = () => {
  const { total, remaining } = useSnapshot();
  const percentComplete = total ? Math.round(((total - remaining) / total) * 100) : 0;
  return (
    <div className="wave-progress">
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${percentComplete}%` }} />
      </div>
      <div className="progress-label">{percentComplete}% ukończono</div>
    </div>
  );
};

const WaveManager = () => {
  const { state, waveData, nextWaveData } = useGameContext();
  const { wave, phase } = state;
  const waveActive = phase === PHASE.WAVE;
  const farmIncome = getFarmIncome(state);

  if (!waveData) return <div className="wave-manager panel">Brak danych fali</div>;

  const totalReward = waveData.reward + farmIncome;

  return (
    <div className="panel wave-section top-section">
      <h3 className="wave-title">Fala {wave}{wave <= FINAL_WAVE ? ` / ${FINAL_WAVE}` : ''}</h3>

      <WaveProgress />

      <WaveComposition label={waveActive ? 'W tej fali:' : 'Ta fala:'} waveData={waveData} />
      <WaveComposition label="Następna:" waveData={nextWaveData} secondary />

      <div className="wave-reward">
        <div className="reward-label">Nagroda (Baza + Farmy)</div>
        <div className="reward-value"><strong>{totalReward}</strong></div>
      </div>
    </div>
  );
};

/** Start button and speed controls. Kept apart so they sit in a fixed spot. */
export const WaveControls = ({ autoStartNextWave, onAutoStartChange }) => {
  const { state, gameSpeed, isPaused, actions } = useGameContext();
  const { phase } = state;
  const waveActive = phase === PHASE.WAVE;
  const gameOver = phase === PHASE.GAME_OVER || phase === PHASE.VICTORY;
  const onPauseToggle = actions.togglePause;
  const onGameSpeedChange = actions.setGameSpeed;

  return (
    <div className="panel wave-section actions-section">
      <button className="primary-btn" onClick={actions.startWave} disabled={phase !== PHASE.BUILD}>
        {waveActive ? 'Fala trwa' : (gameOver ? 'Koniec gry' : 'Rozpocznij falę')}
      </button>

      <div className="speed-controls speed-controls--below">
        <button className={`speed-btn ${isPaused ? 'active' : ''}`} onClick={onPauseToggle} disabled={!waveActive} title="Pauza" aria-label="Pauza">⏸</button>
        {[1, 2, 3].map((speed) => (
          <button
            key={speed}
            className={`speed-btn ${gameSpeed === speed && !isPaused ? 'active' : ''}`}
            onClick={() => { onGameSpeedChange(speed); if (isPaused) onPauseToggle(); }}
            title={`Prędkość ×${speed}`}
            aria-label={`Prędkość ×${speed}`}
          >
            {'▶'.repeat(speed)}
          </button>
        ))}
      </div>

      <div className="auto-start-row">
        <label htmlFor="auto-start-toggle">Automatyczny start fal</label>
        <button
          id="auto-start-toggle"
          role="switch"
          aria-checked={autoStartNextWave}
          className={`pill-toggle ${autoStartNextWave ? 'pill-toggle--on' : ''}`}
          onClick={() => onAutoStartChange(!autoStartNextWave)}
        >
          <span className="pill-toggle__thumb" />
        </button>
      </div>
    </div>
  );
};

export default WaveManager;
