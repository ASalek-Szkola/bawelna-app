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
  const maxLevel = towerData.levels.length;
  const current = towerData.levels[currentLevel];
  const next = towerData.levels[currentLevel + 1] ?? null;
  const sellValue = getSellValue(selectedTower);
  const shoots = (current.damage ?? 0) > 0;
  const canAffordUpgrade = next && state.money >= next.cost;
  const modifiers = damageModifierLines(towerData);

  return (
    <div className="tower-info">
      <section className="tower-card-section tower-header">
        <img src={resolveSprite(towerData.image)} alt="" className="tower-image" />
        <div className="tower-header-text">
          <h3 className="tower-title">{towerData.name}</h3>
          <div className="tower-level">Poziom {currentLevel + 1} / {maxLevel}</div>
        </div>
      </section>

      <p className="tower-description">{towerData.description}</p>

      <section className="tower-card-section">
        <h4 className="tower-section-title">
          Statystyki
          {next && <span className="tower-section-hint">po ulepszeniu</span>}
        </h4>
        {towerStatRows(current, next).map((row) => (
          <div className="stat-row" key={row.key}>
            <span className="stat-label">{row.label}</span>
            <span className="stat-value">
              <span className="stat-current">{row.current}</span>
              {row.next && (
                <span className={`stat-next${row.improved ? ' improved' : ''}`}>→ {row.next}</span>
              )}
            </span>
          </div>
        ))}
        {modifiers.length > 0 && (
          <div className="stat-notes">
            {modifiers.map((line) => <div className="stat-note" key={line}>{line}</div>)}
          </div>
        )}
      </section>

      {shoots && (
        <section className="tower-card-section">
          <h4 className="tower-section-title">Celowanie</h4>
          <button
            className="tower-btn target-btn"
            onClick={() => actions.setTargeting(id, targetingMode === 'first' ? 'strongest' : 'first')}
            aria-label="Zmień tryb celowania"
          >
            {TARGETING_LABELS[targetingMode] ?? targetingMode}
            <span className="target-btn-hint">zmień</span>
          </button>
        </section>
      )}

      <section className="tower-card-section tower-actions">
        {next ? (
          <button className="tower-btn upgrade-btn" onClick={() => actions.upgradeTower(id)} disabled={!canAffordUpgrade}>
            Ulepsz <span className="btn-cost">{next.cost} <CoinIcon /></span>
          </button>
        ) : (
          <div className="tower-maxed">Maksymalny poziom</div>
        )}
        <button className="tower-btn sell-btn" onClick={() => actions.sellTower(id)}>
          Sprzedaj <span className="btn-cost">+{sellValue} <CoinIcon /></span>
        </button>
      </section>
    </div>
  );
};

export default TowerInfo;
