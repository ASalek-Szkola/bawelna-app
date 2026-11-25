import { useRef, useMemo, useCallback } from 'react';
import { useGameContext } from '../../context/gameContext';
import useSnapshot from '../../hooks/useSnapshot';
import Tower from './Tower';
import Enemy from './Enemy';
import PathMarkers from './PathMarkers';
import towerConfig from '../../config/towerConfig.json';
import { isPointOnPath, isOverlappingTower } from '../../utils/pathUtils';
import GameImage from '../common/GameImage';
import { TOWER_SIZE } from '../../config/gameConstants';
import '../../styles/GameBoard.css';

// These two layers are the only parts of the board that update every frame.
const TowerLayer = ({ towers, isPlacing, altGraphics, onSelect, onContextSelect }) => {
  const { lastShots } = useSnapshot();
  return towers.map((tower) => (
    <Tower
      key={tower.id}
      id={tower.id}
      x={tower.x}
      y={tower.y}
      type={tower.type}
      level={tower.level}
      shotAt={lastShots[tower.id]?.time}
      onSelect={onSelect}
      onContextSelect={onContextSelect}
      isPlacingNewTower={isPlacing}
      altGraphics={altGraphics}
    />
  ));
};

// Shots stay drawn this long in simulated time; the CSS animation fades them sooner.
const SHOT_EFFECT_MS = 150;

/** Shot lines from towers to their targets, and the coins each kill paid. */
const EffectsLayer = ({ towers, width, height }) => {
  const { lastShots, recentKills, time } = useSnapshot();
  return (
    <>
      <svg className="effects-layer" width={width} height={height} aria-hidden="true">
        {towers.map((tower) => {
          const shot = lastShots[tower.id];
          if (!shot || time - shot.time > SHOT_EFFECT_MS) return null;
          return (
            <line
              key={`${tower.id}-${shot.time}`}
              className={`shot-line shot-line--${tower.type}`}
              x1={tower.x + TOWER_SIZE / 2}
              y1={tower.y + TOWER_SIZE / 2}
              x2={shot.x}
              y2={shot.y}
            />
          );
        })}
      </svg>
      {recentKills.map((kill) => kill.reward > 0 && (
        <span key={kill.id} className="kill-reward" style={{ left: kill.x, top: kill.y }} aria-hidden="true">
          +{kill.reward}
        </span>
      ))}
    </>
  );
};

// An enemy flashes for this long after a hit, in simulated time.
const HIT_FLASH_MS = 100;

const EnemyLayer = () => {
  const { enemies, time } = useSnapshot();
  return enemies.map((enemy) => (
    <Enemy
      key={enemy.id}
      type={enemy.type}
      x={enemy.x}
      y={enemy.y}
      health={enemy.health}
      maxHealth={enemy.maxHealth}
      hit={enemy.hitAt != null && time - enemy.hitAt < HIT_FLASH_MS}
      slowed={enemy.slowTimer > 0}
    />
  ));
};

const GameBoard = ({ scale = 1, mapData, altGraphics = false }) => {
  const { state, selectedTower, shopSelectedType, actions } = useGameContext();
  const { towers } = state;
  const onBoardClick = actions.placeTower;
  const onBoardRightClick = actions.cancelSelection;
  // Preview is positioned via a ref and direct style writes to avoid re-renders on mouse move
  const previewRef = useRef(null);
  const path = mapData?.path;
  const pathWidth = mapData?.pathWidth;

  const updatePreviewValidity = useCallback((x, y) => {
    if (!shopSelectedType) return false;
    const onPath = isPointOnPath(x, y, path, pathWidth);
    const overlapping = towers.some(t => isOverlappingTower(x, y, t.x, t.y, TOWER_SIZE));
    return !onPath && !overlapping;
  }, [shopSelectedType, towers, path, pathWidth]);

  const handleBoardClick = (e) => {
    if (!onBoardClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round((e.clientX - rect.left) / scale);
    const y = Math.round((e.clientY - rect.top) / scale);
    onBoardClick(x, y);
  };

  const handleMouseMove = (e) => {
    if (!shopSelectedType) {
      if (previewRef.current) previewRef.current.style.display = 'none';
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round((e.clientX - rect.left) / scale);
    const y = Math.round((e.clientY - rect.top) / scale);
    const isValid = updatePreviewValidity(x, y);

    if (previewRef.current) {
      previewRef.current.style.display = 'block';
      previewRef.current.style.left = `${x}px`;
      previewRef.current.style.top = `${y}px`;
      previewRef.current.style.opacity = isValid ? '1' : '0.6';

      const ring = previewRef.current.querySelector('.preview-range-ring');
      if (ring) {
        ring.style.background = isValid ? 'var(--preview-valid-fill)' : 'var(--preview-invalid-fill)';
        ring.style.borderColor = isValid ? 'var(--preview-valid-border)' : 'var(--preview-invalid-border)';
      }
      const icon = previewRef.current.querySelector('.preview-validity-icon');
      if (icon) {
        icon.textContent = isValid ? '✓' : '✗';
        icon.style.color = isValid ? 'var(--preview-valid-border, #4caf50)' : 'var(--preview-invalid-border, #f44336)';
      }
      const img = previewRef.current.querySelector('img');
      if (img) {
        img.style.filter = isValid ? 'none' : 'grayscale(100%) brightness(0.5)';
      }
    }
  };

  const handleMouseLeave = () => {
    if (previewRef.current) previewRef.current.style.display = 'none';
  };

  // Pre-compute preview data (only when shopSelectedType changes)
  const previewData = useMemo(() => {
    if (!shopSelectedType) return null;
    const towerData = towerConfig[shopSelectedType];
    const range = towerData?.levels?.[0]?.range ?? 100;
    return { towerData, range, diameter: range * 2 };
  }, [shopSelectedType]);

  if (!mapData) return null;
  const { width, height } = mapData.board;
  const pathD = path.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');

  return (
    <div
      className="game-board-inner"
      onClick={handleBoardClick}
      onContextMenu={(e) => {
        if (shopSelectedType) e.preventDefault(); 
        if (onBoardRightClick) onBoardRightClick();
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 0 }}>
        <path d={pathD} stroke="var(--path-color)" strokeWidth={pathWidth} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.85" />
        <PathMarkers path={path} />
      </svg>

      <TowerLayer
        towers={towers}
        isPlacing={!!shopSelectedType}
        altGraphics={altGraphics}
        onSelect={actions.selectTower}
        onContextSelect={actions.selectTower}
      />

      <EnemyLayer />

      <EffectsLayer towers={towers} width={mapData.board.width} height={mapData.board.height} />

      {/* Tower placement preview — positioned via direct DOM manipulation, not state */}
      {previewData && (
        <div 
          ref={previewRef}
          style={{ 
            position: 'absolute', 
            left: 0, 
            top: 0, 
            pointerEvents: 'none', 
            transform: 'translate(-50%, -50%)', 
            zIndex: 18,
            display: 'none',
          }}
        >
          <div 
            className="preview-range-ring"
            style={{ 
              position: 'absolute', left: '50%', top: '50%', 
              transform: 'translate(-50%, -50%)', 
              width: `${previewData.diameter}px`, height: `${previewData.diameter}px`, 
              borderRadius: '50%', 
              background: 'var(--preview-valid-fill)', 
              border: '2px solid var(--preview-valid-border)', 
              boxSizing: 'border-box', zIndex: 0, pointerEvents: 'none' 
            }} 
          />
          <div style={{ width: `${TOWER_SIZE}px`, height: `${TOWER_SIZE}px`, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 20, position: 'relative' }}>
            <GameImage 
              src={previewData.towerData?.image}
              alt=""
              altGraphics={altGraphics}
              size={TOWER_SIZE}
              style={{ opacity: 0.98 }}
            />
            <span 
              className="preview-validity-icon"
              style={{ 
                position: 'absolute', top: -8, right: -8, 
                fontSize: 16, fontWeight: 'bold', 
                textShadow: '0 1px 3px rgba(0,0,0,0.5)',
                zIndex: 21,
              }}
              aria-hidden="true"
            >
              ✓
            </span>
          </div>
        </div>
      )}

      {selectedTower && selectedTower.x != null && selectedTower.y != null && (
        <>
          <div style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', background: 'var(--selection-dim)', zIndex: 30, pointerEvents: 'none', transition: 'opacity 0.3s ease' }} />
          {(() => {
            const towerData = towerConfig[selectedTower.type];
            if (!towerData) return null;
            const lvl = Math.min(selectedTower.level, towerData.levels.length - 1);
            const range = towerData.levels[lvl].range ?? 100;
            const diameter = range * 2;
            const centerX = selectedTower.x + TOWER_SIZE / 2;
            const centerY = selectedTower.y + TOWER_SIZE / 2;

            return (
              <div key={`sel-${selectedTower.id}`} style={{ position: 'absolute', left: `${centerX}px`, top: `${centerY}px`, pointerEvents: 'none', transform: 'translate(-50%, -50%)', zIndex: 40 }}>
                <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: `${diameter}px`, height: `${diameter}px`, borderRadius: '50%', background: 'var(--range-fill)', border: `2px solid var(--range-border)`, boxSizing: 'border-box', pointerEvents: 'none' }} />
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
};

export default GameBoard;
