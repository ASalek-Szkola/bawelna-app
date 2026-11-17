import { useSyncExternalStore } from 'react';
import { useGameContext } from '../context/gameContext';

/** The latest engine snapshot; re-renders the caller once per frame during a wave. */
export default function useSnapshot() {
  const { snapshotStore } = useGameContext();
  return useSyncExternalStore(snapshotStore.subscribe, snapshotStore.get);
}
