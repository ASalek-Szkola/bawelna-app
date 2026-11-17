import { memo } from 'react';
import enemyConfig from '../../config/enemyConfig.json';
import { resolveConfiguredAssetPath } from '../../utils/assetUtils';
import { ENEMY_SIZE } from '../../config/gameConstants';
import '../../styles/Enemy.css';

const HALF = ENEMY_SIZE / 2;

// Positioned with transform only: no layout per frame, and no transition, so
// what is drawn is exactly where the towers are aiming.
const Enemy = ({ type, x, y, health, maxHealth }) => {
  const enemyData = enemyConfig[type];
  if (!enemyData || health <= 0) return null;

  const healthPercent = Math.max(0, Math.min(100, (health / (maxHealth || enemyData.health)) * 100));
  const barColor = healthPercent > 50
    ? 'var(--enemy-health-high)'
    : healthPercent > 20 ? 'var(--enemy-health-mid)' : 'var(--enemy-health-low)';

  return (
    <div
      className="enemy"
      aria-hidden="true"
      style={{
        width: `${ENEMY_SIZE}px`,
        height: `${ENEMY_SIZE}px`,
        transform: `translate3d(${x - HALF}px, ${y - HALF}px, 0)`,
      }}
    >
      <div className="enemy-bar-bg">
        <div className="enemy-bar-fill" style={{ width: `${healthPercent}%`, backgroundColor: barColor }} />
      </div>
      <img src={resolveConfiguredAssetPath(enemyData.image)} alt="" className="enemy-sprite" />
    </div>
  );
};

export default memo(Enemy);
