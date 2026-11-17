import { QUESTIONS } from '../../engine/gameReducer';

const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** End-of-run summary: how many quiz answers were right, and what to review. */
const QuizSummary = ({ answers }) => {
  if (answers.length === 0) return null;
  const correct = answers.filter((a) => a.correct).length;
  const missed = answers.filter((a) => !a.correct).map((a) => byId[a.questionId]).filter(Boolean);

  return (
    <div className="quiz-summary">
      <p className="quiz-summary-score">
        Quiz: <strong>{correct} / {answers.length}</strong> poprawnych
      </p>
      {missed.length > 0 && (
        <>
          <p className="quiz-summary-heading">Warto powtórzyć:</p>
          <ul className="quiz-summary-list">
            {missed.map((q) => (
              <li key={q.id}>
                <strong>{q.options[q.correctIndex]}</strong> — {q.fact}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default QuizSummary;
