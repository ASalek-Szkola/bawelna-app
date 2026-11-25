import { useGameContext } from '../../context/gameContext';
import { sellValue as getSellValue } from '../../engine/gameReducer';
import towerConfig from '../../config/towerConfig.json';
import { resolveSprite } from '../../utils/assetUtils';
import { towerStatRows, damageModifierLines } from '../../utils/towerStats';
import CoinIcon from '../common/CoinIcon';
import '../../styles/TowerInfo.css';

const TARGETING_LABELS = { first: 'Pierwszy', strongest: 'Najsilniejszy' };

const TowerInfo = () => {
  const { state, selectedTower, actions } = useGameContext();
  const { id, type, level, targetingMode = 'first' } = selectedTower;

  const towerData = towerConfig[type];
  if (!towerData) return <p>Nieznany typ wieży</p>;

  const currentLevel = Math.min(level, towerData.levels.length - 1);
  const current = towerData.levels[currentLevel];
  const next = towerData.levels[currentLevel + 1] ?? null;
  const shoots = (current.damage ?? 0) > 0;

  return (
    <div className="tower-info">
      <div className="tower-header">
        <img src={resolveSprite(towerData.image)} alt="" className="tower-image" />
        <div>
          <h3 className="tower-title">{towerData.name}</h3>
          <div className="tower-level">poz. {currentLevel + 1}</div>
        </div>
        <button
          className="tower-close"
          onClick={actions.cancelSelection}
          aria-label="Zamknij i wróć do sklepu"
          title="Wróć do sklepu (Esc)"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <p className="tower-description">{towerData.description}</p>

      <div className="tower-box">
        {towerStatRows(current, next).map((row) => (
          <div className="stat-row" key={row.key}>
            <span className="stat-label">{row.label}</span>
            <span className="stat-value">
              {row.current}
              {row.next && <span className={`stat-next${row.improved ? ' improved' : ''}`}> → {row.next}</span>}
            </span>
          </div>
        ))}
        {damageModifierLines(towerData).map((line) => <div className="stat-note" key={line}>{line}</div>)}
      </div>

      <div className="tower-box tower-actions">
        {next && (
          <button className="tower-btn" onClick={() => actions.upgradeTower(id)} disabled={state.money < next.cost} title="Klawisz U" aria-keyshortcuts="U">
            Ulepsz ({next.cost} <CoinIcon />)
          </button>
        )}
        <button className="tower-btn" onClick={() => actions.sellTower(id)} title="Klawisz S" aria-keyshortcuts="S">
          Sprzedaj ({getSellValue(selectedTower)} <CoinIcon />)
        </button>
        {shoots && (
          <button
            className="tower-btn target-btn"
            onClick={() => actions.setTargeting(id, targetingMode === 'first' ? 'strongest' : 'first')}
            aria-label="Zmień tryb celowania"
          >
            Cel: {TARGETING_LABELS[targetingMode] ?? targetingMode}
          </button>
        )}
      </div>
    </div>
  );
};

export default TowerInfo;
