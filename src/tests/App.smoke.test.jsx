import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import App from '../App';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;

const text = () => container.textContent;
const button = (label) => [...container.querySelectorAll('button')].find((b) => b.textContent.includes(label));

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

describe('App smoke test', () => {
  it('renders, places a tower and plays the first wave to the quiz or next wave', () => {
    act(() => root.render(<App />));
    expect(text()).toContain('Fala 1');

    // Buy a basic tower and drop it next to the start of the first map's path.
    const card = container.querySelector('.tower-card');
    act(() => card.click());
    const board = container.querySelector('.game-board-inner');
    board.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 700, right: 1000, bottom: 700 });
    act(() => board.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 100, clientY: 160 })));
    expect(container.querySelectorAll('.tower')).toHaveLength(1);

    act(() => button('Rozpocznij falę').click());
    expect(text()).toContain('Fala trwa');

    // Advance up to five minutes of game time.
    for (let i = 0; i < 300 && text().includes('Fala trwa'); i++) {
      act(() => vi.advanceTimersByTime(1000));
    }

    expect(text()).toContain('Bonusowy Quiz');

    act(() => container.querySelector('.quiz-answer').click());
    act(() => button('Sprawdź').click());
    act(() => button('Dalej').click());

    expect(text()).not.toContain('Bonusowy Quiz');
    expect(text()).toContain('Fala 2');
    expect(button('Rozpocznij falę').disabled).toBe(false);
  });

  it('picks a tower, starts a wave and cancels with the keyboard', () => {
    act(() => root.render(<App />));
    const press = (key) => act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key })));

    press('1');
    expect(container.querySelector('.tower-card.selected')).not.toBeNull();
    press('Escape');
    expect(container.querySelector('.tower-card.selected')).toBeNull();

    press(' ');
    expect(text()).toContain('Fala trwa');
  });
});
