import { memo } from 'react';
import towerConfig from '../../config/towerConfig.json';
import GameImage from '../common/GameImage';
import { TOWER_SIZE } from '../../config/gameConstants';
import '../../styles/Tower.css';

// Handlers take the tower id and are stable, so plain memo comparison is safe.
const Tower = ({ id, x, y, type, level, shotAt, onSelect, onContextSelect, isPlacingNewTower, altGraphics }) => {
  const towerData = towerConfig[type];
  if (!towerData) return null;

  return (
    <div
      className={`tower tower-lvl-${level}`}
      style={{
        left: `${x}px`,
        top: `${y}px`,
        position: 'absolute',
        width: `${TOWER_SIZE}px`,
        height: `${TOWER_SIZE}px`,
        cursor: isPlacingNewTower ? 'default' : 'pointer',
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (!isPlacingNewTower) onSelect(id);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isPlacingNewTower) onContextSelect(id);
      }}
      aria-label={`Wieżyczka ${type}`}
    >
      <GameImage
        src={towerData.image}
        alt={`${type} tower`}
        altGraphics={altGraphics}
        size={`${TOWER_SIZE}px`}
      />
      {/* Remounts on every shot (new key), which replays the CSS flash. */}
      {shotAt != null && <span key={shotAt} className="tower-shot-flash" aria-hidden="true" />}
    </div>
  );
};

export default memo(Tower);
