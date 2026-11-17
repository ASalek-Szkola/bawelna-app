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
          <button className="tower-btn" onClick={() => actions.upgradeTower(id)} disabled={state.money < next.cost}>
            Ulepsz ({next.cost} <CoinIcon />)
          </button>
        )}
        <button className="tower-btn" onClick={() => actions.sellTower(id)}>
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
