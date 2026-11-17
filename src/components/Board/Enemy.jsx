// \components\Board\Enemy.jsx
import { memo } from 'react';
import PropTypes from 'prop-types';
import enemyConfig from '../../config/enemyConfig.json';
import { resolveConfiguredAssetPath } from '../../utils/assetUtils';
import { ENEMY_SIZE } from '../../config/gameConstants';
import '../../styles/Enemy.css';

const Enemy = ({ type, x, y, health, maxHealth: maxHealthProp }) => {
  const enemyData = enemyConfig[type];
  if (!enemyData) return null;

  const { image } = enemyData;

  if (health <= 0) return null;

  const SIZE = ENEMY_SIZE;

  const maxHealth = maxHealthProp || enemyData.health;
  const healthPercent = Math.max(0, Math.min(100, (health / maxHealth) * 100));
  
  return (
    <div
      className="enemy"
      style={{
        position: 'absolute',
        left: `${x}px`,
        top: `${y}px`,
        width: `${SIZE}px`,
        height: `${SIZE}px`,
        transform: 'translate(-50%, -50%)',
        transition: 'left 0.1s linear, top 0.1s linear',
        pointerEvents: 'none'
      }}
    >
      {healthPercent > 0 && (
        <div className="enemy-bar-bg" role="progressbar" aria-valuenow={health} aria-valuemin={0} aria-valuemax={maxHealth} aria-label={`Zdrowie ${type}: ${Math.round(healthPercent)}%`}>
          <div className="enemy-bar-fill" style={{ width: `${healthPercent}%`, backgroundColor: healthPercent > 50 ? 'var(--enemy-health-high)' : healthPercent > 20 ? 'var(--enemy-health-mid)' : 'var(--enemy-health-low)' }} />
        </div>
      )}

      <img src={resolveConfiguredAssetPath(image)} alt={`${type} enemy`} style={{ width: '100%', height: '100%', display: 'block', opacity: health > 0 ? 1 : 0, transition: 'opacity 0.2s' }} />
    </div>
  );
};

Enemy.propTypes = {
  type: PropTypes.string.isRequired,
  x: PropTypes.number.isRequired,
  y: PropTypes.number.isRequired,
  health: PropTypes.number,
  maxHealth: PropTypes.number,
};

Enemy.defaultProps = {
  health: 0,
};

function areEqual(prev, next) {
  return prev.type === next.type &&
    prev.health === next.health &&
    prev.maxHealth === next.maxHealth &&
    prev.x === next.x &&
    prev.y === next.y;
}

export default memo(Enemy, areEqual);