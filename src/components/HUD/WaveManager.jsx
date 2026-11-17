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
        {toughness > 1.05 && <span className="toughness" title="Wrogowie mają więcej życia niż zwykle"> wytrzymałość ×{toughness.toFixed(1)}</span>}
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

const WaveManager = ({ autoStartNextWave, onAutoStartChange }) => {
  const { state, waveData, nextWaveData, gameSpeed, isPaused, actions } = useGameContext();
  const { wave, phase } = state;
  const waveActive = phase === PHASE.WAVE;
  const gameOver = phase === PHASE.GAME_OVER || phase === PHASE.VICTORY;
  const farmIncome = getFarmIncome(state);
  const onStartWave = actions.startWave;
  const onPauseToggle = actions.togglePause;
  const onGameSpeedChange = actions.setGameSpeed;

  if (!waveData) return <div className="wave-manager panel">Brak danych fali</div>;

  const totalReward = waveData.reward + farmIncome;

  return (
    <>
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

      <div className="panel wave-section bottom-section">
        <div className="wave-actions">
          <div className="settings-section auto-start-section">
            <label>Automatycznie rozpocznij następną falę</label>
            <div className="toggle-row">
              <button
                id="auto-start-toggle"
                role="switch"
                aria-checked={autoStartNextWave}
                className={`pill-toggle ${autoStartNextWave ? 'pill-toggle--on' : ''}`}
                onClick={() => onAutoStartChange(!autoStartNextWave)}
                title={autoStartNextWave ? 'Wyłącz automatyczne rozpoczęcie' : 'Włącz automatyczne rozpoczęcie'}
              >
                <span className="pill-toggle__thumb" />
              </button>
              <span className="toggle-label-hint">{autoStartNextWave ? 'Włączone' : 'Wyłączone'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="panel wave-section actions-section">
        <div className="wave-actions">
          <button className="primary-btn" onClick={onStartWave} disabled={phase !== PHASE.BUILD} aria-label={waveActive ? 'Fala trwa' : (gameOver ? 'Koniec gry' : 'Rozpocznij falę')}>
            {waveActive ? 'Fala trwa' : (gameOver ? 'Koniec gry' : 'Rozpocznij falę')}
          </button>

          {waveActive && (
            <div className="speed-controls speed-controls--below">
              <button className={`speed-btn ${isPaused ? 'active' : ''}`} onClick={onPauseToggle} title="Pauza">⏸</button>
              <button className={`speed-btn ${gameSpeed === 1 && !isPaused ? 'active' : ''}`} onClick={() => { onGameSpeedChange(1); if(isPaused) onPauseToggle(); }} title="x1">▶</button>
              <button className={`speed-btn ${gameSpeed === 2 && !isPaused ? 'active' : ''}`} onClick={() => { onGameSpeedChange(2); if(isPaused) onPauseToggle(); }} title="x2">▶▶</button>
              <button className={`speed-btn ${gameSpeed === 3 && !isPaused ? 'active' : ''}`} onClick={() => { onGameSpeedChange(3); if(isPaused) onPauseToggle(); }} title="x3">▶▶▶</button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default WaveManager;
