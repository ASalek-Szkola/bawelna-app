import { useState, useLayoutEffect } from 'react';

// Matches the stacked layout breakpoint in layout.css.
const STACKED_LAYOUT = '(max-width: 1024px)';
export const BOARD_BORDER = 8; // 4px border on each side of .game-board-wrapper
// Sprites are 128 px, so the board can grow past its native size without blurring.
const MAX_SCALE = 1.6;
const STACKED_MAX_HEIGHT = 0.7;

/** Scale that fits the board into the measured container, up to MAX_SCALE. */
export default function useBoardScaling(board, containerRef) {
  const [boardScale, setBoardScale] = useState(1);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!board || !el || typeof ResizeObserver === 'undefined') return undefined;

    const update = () => {
      const stacked = window.matchMedia?.(STACKED_LAYOUT).matches;
      // clientWidth/Height include the container's padding, which the board must not cover.
      const style = getComputedStyle(el);
      const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) || 0;
      const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) || 0;
      const widthScale = (el.clientWidth - padX - BOARD_BORDER) / board.width;
      // Stacked, the page scrolls, so cap the board at part of the window to keep the shop in reach.
      const availableHeight = stacked ? window.innerHeight * STACKED_MAX_HEIGHT : el.clientHeight - padY;
      const heightScale = (availableHeight - BOARD_BORDER) / board.height;
      const next = Math.max(0.1, Math.min(MAX_SCALE, widthScale, heightScale));
      setBoardScale((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    // The stacked cap depends on the window height, which the container does not track.
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [board, containerRef]);

  return boardScale;
}
