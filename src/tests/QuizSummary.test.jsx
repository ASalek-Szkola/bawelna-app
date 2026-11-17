import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import QuizSummary from '../components/Quiz/QuizSummary';
import { QUESTIONS } from '../engine/gameReducer';

describe('QuizSummary', () => {
  it('shows the score and the facts behind missed questions', () => {
    const [right, wrong] = QUESTIONS;
    const html = renderToStaticMarkup(
      <QuizSummary answers={[{ questionId: right.id, correct: true }, { questionId: wrong.id, correct: false }]} />,
    );
    expect(html).toContain('1 / 2');
    expect(html).toContain(wrong.fact);
    expect(html).not.toContain(right.fact);
  });

  it('renders nothing when no question was answered', () => {
    expect(renderToStaticMarkup(<QuizSummary answers={[]} />)).toBe('');
  });
});
