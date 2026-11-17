// Path geometry: enemies store `progress` (distance travelled) and their
// position is derived from it, so movement carries across waypoints exactly.

const cache = new WeakMap();

export function buildPath(points) {
  let geometry = cache.get(points);
  if (geometry) return geometry;

  const cumulative = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    cumulative.push(cumulative[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  geometry = { points, cumulative, length: cumulative[cumulative.length - 1] };
  cache.set(points, geometry);
  return geometry;
}

export function positionAt(geometry, progress) {
  const { points, cumulative, length } = geometry;
  if (progress <= 0) return { x: points[0].x, y: points[0].y };
  if (progress >= length) {
    const last = points[points.length - 1];
    return { x: last.x, y: last.y };
  }
  let i = 1;
  while (cumulative[i] < progress) i++;
  const a = points[i - 1];
  const b = points[i];
  const segment = cumulative[i] - cumulative[i - 1];
  const t = segment === 0 ? 0 : (progress - cumulative[i - 1]) / segment;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
