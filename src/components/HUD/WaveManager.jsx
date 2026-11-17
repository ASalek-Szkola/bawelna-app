import { useGameContext } from '../../context/gameContext';
import useSnapshot from '../../hooks/useSnapshot';
import { PHASE, farmIncome as getFarmIncome } from '../../engine/gameReducer';
import enemyConfig from '../../config/enemyConfig.json';
import { FINAL_WAVE } from '../../config/gameConstants';
import { resolveConfiguredAssetPath } from '../../utils/assetUtils';
import '../../styles/WaveManager.css';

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

        <div className="wave-upcoming">
          <div className="upcoming-label">Nadchodzące:</div>
          <div className="upcoming-list">
            {nextWaveData && nextWaveData.enemies && nextWaveData.enemies.length > 0 ? nextWaveData.enemies.flatMap(e => Array.from({ length: Math.min(e.count, 6) }).map((_, i) => (
              <div key={`${e.type}-${i}`} className="enemy-tile">
                <img src={resolveConfiguredAssetPath(enemyConfig[e.type]?.image)} alt={e.type} className="enemy-img" onError={(ev) => { ev.target.style.display = 'none'; }} />
              </div>
            ))) : <div className="muted">Brak podglądu / Koniec fal</div>}
          </div>
        </div>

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
