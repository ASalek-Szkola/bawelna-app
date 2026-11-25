import { memo, useMemo } from 'react';
import { buildPath, positionAt } from '../../engine/path';

const ARROW_SPACING = 140;
const EDGE_INSET = 44;

function angleAt(geometry, progress) {
  const { points, cumulative } = geometry;
  let i = 1;
  while (i < points.length - 1 && cumulative[i] < progress) i++;
  const a = points[i - 1];
  const b = points[i];
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

/** Direction arrows along the path, and labels where enemies enter and leave. */
const PathMarkers = ({ path }) => {
  const { arrows, start, end } = useMemo(() => {
    const geometry = buildPath(path);
    const list = [];
    // Arrows start and stop clear of the labels at both ends.
    for (let d = ARROW_SPACING; d < geometry.length - 100; d += ARROW_SPACING) {
      list.push({ ...positionAt(geometry, d), angle: angleAt(geometry, d) });
    }
    return {
      arrows: list,
      start: positionAt(geometry, EDGE_INSET),
      end: positionAt(geometry, geometry.length - EDGE_INSET),
    };
  }, [path]);

  return (
    <g className="path-markers" aria-hidden="true">
      {arrows.map(({ x, y, angle }) => (
        <path
          key={`${x}-${y}`}
          className="path-arrow"
          d="M -6 -8 L 4 0 L -6 8"
          transform={`translate(${x} ${y}) rotate(${angle})`}
        />
      ))}
      <g className="path-label path-label--start" transform={`translate(${start.x} ${start.y})`}>
        <rect x="-28" y="-11" width="56" height="22" rx="11" />
        <text textAnchor="middle" dominantBaseline="central">START</text>
      </g>
      <g className="path-label path-label--end" transform={`translate(${end.x} ${end.y})`}>
        <rect x="-30" y="-11" width="60" height="22" rx="11" />
        <text textAnchor="middle" dominantBaseline="central">WYJŚCIE</text>
      </g>
    </g>
  );
};

export default memo(PathMarkers);
