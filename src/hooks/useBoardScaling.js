import { useState, useLayoutEffect } from 'react';

// Matches the stacked layout breakpoint in layout.css. Below it the board area
// grows with its content, so only the width can limit the scale.
const STACKED_LAYOUT = '(max-width: 1024px)';
const BOARD_BORDER = 8; // 4px border on each side of .game-board-wrapper

/** Scale that fits the board into the measured container, never above 1. */
export default function useBoardScaling(board, containerRef) {
  const [boardScale, setBoardScale] = useState(1);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!board || !el || typeof ResizeObserver === 'undefined') return undefined;

    const update = () => {
      const stacked = window.matchMedia?.(STACKED_LAYOUT).matches;
      const widthScale = (el.clientWidth - BOARD_BORDER) / board.width;
      const heightScale = stacked ? Infinity : (el.clientHeight - BOARD_BORDER) / board.height;
      const next = Math.max(0.1, Math.min(1, widthScale, heightScale));
      setBoardScale((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [board, containerRef]);

  return boardScale;
}
