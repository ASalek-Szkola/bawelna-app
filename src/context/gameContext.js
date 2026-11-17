import { createContext, useContext } from 'react';

const GameContext = createContext(null);

export function useGameContext() {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGameContext must be used within a GameContext provider');
  }
  return ctx;
}

export default GameContext;
