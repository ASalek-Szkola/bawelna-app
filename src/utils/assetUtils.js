// Only sprites in src/assets/sprites are bundled. Config refers to them by file
// name (e.g. "zbieracz1.webp"); alternative graphics use a "-alt" suffix
// ("zbieracz1-alt.webp") and fall back to the normal sprite when missing.

const SPRITES = import.meta.glob('../assets/sprites/*.webp', { eager: true, import: 'default' });

const byName = Object.fromEntries(
  Object.entries(SPRITES).map(([key, url]) => [key.slice(key.lastIndexOf('/') + 1), url]),
);

export function hasSprite(name) {
  return typeof name === 'string' && name in byName;
}

export function resolveSprite(name, useAlt = false) {
  if (!name) return '';
  if (useAlt) {
    const altName = name.replace(/\.webp$/i, '-alt.webp');
    if (byName[altName]) return byName[altName];
  }
  return byName[name] ?? '';
}
