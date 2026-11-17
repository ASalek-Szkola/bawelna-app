// Tiny external store for the per-frame engine snapshot. Components that draw
// the wave subscribe with useSyncExternalStore; nothing else re-renders per frame.

export function createSnapshotStore(initial) {
  let value = initial;
  const listeners = new Set();
  return {
    get: () => value,
    set(next) {
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
