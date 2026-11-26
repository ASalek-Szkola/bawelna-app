import towerConfig from '../../config/towerConfig.json';
import { useGameContext } from '../../context/gameContext';
import GameImage from '../common/GameImage';
import CoinIcon from '../common/CoinIcon';
import { towerStatRows, damageModifierLines } from '../../utils/towerStats';
import { HOTKEY_HELP } from '../../hooks/useHotkeys';
import '../../styles/TowerShop.css';

const TowerShop = ({ altGraphics = false }) => {
  const { state, shopSelectedType: selectedType, actions } = useGameContext();
  const { money } = state;

  return (
    <div className="tower-shop">
      <h3>Wieżyczki</h3>
      <div className="tower-shop-grid">
        {Object.entries(towerConfig).map(([type, data], index) => {
          const level1 = data.levels[0];
          const affordable = money >= level1.cost;
          const isSelected = selectedType === type;
          const rows = towerStatRows(level1);
          const select = () => { if (affordable) actions.selectShopType(type); };
          return (
            <div
              key={type}
              role="button"
              tabIndex={0}
              aria-label={`Wybierz: ${data.name}. Koszt ${level1.cost} monet. Klawisz ${index + 1}.`}
              aria-disabled={!affordable}
              className={`tower-card ${isSelected ? 'selected' : ''} ${!affordable ? 'disabled' : ''}`}
              onClick={select}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); } }}
            >
              <kbd className="hotkey-badge" aria-hidden="true">{index + 1}</kbd>
              <div className="cost-badge">{level1.cost} <CoinIcon size={12} /></div>
              <GameImage
                src={data.image}
                alt=""
                altGraphics={altGraphics}
                className="tower-card-image"
              />
              <div className="tower-name">{data.name}</div>
              <div className="tower-stats">
                {rows.slice(0, 2).map((r) => `${r.label} ${r.current}`).join(' · ')}
              </div>

              <div className="tooltip">
                <div className="tooltip-title">{data.name}</div>
                <div className="tooltip-description">{data.description}</div>
                {rows.map((r) => <div key={r.key}>{r.label}: {r.current}</div>)}
                {damageModifierLines(data).map((line) => <div key={line}>{line}</div>)}
                <div className="tooltip-footer">Kliknij, aby wybrać</div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="shop-instructions">
        Wybierz wieżyczkę, a następnie kliknij planszę, aby ją postawić (nie można na ścieżce).
      </p>
      <details className="hotkey-help">
        <summary>Skróty klawiszowe</summary>
        <dl>
          {HOTKEY_HELP.map(([key, label]) => (
            <div key={key}>
              <dt><kbd>{key}</kbd></dt>
              <dd>{label}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
};

export default TowerShop;
