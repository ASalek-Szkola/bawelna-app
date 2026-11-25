import { useEffect, useState, useRef } from 'react';
import { useGameContext } from '../../context/gameContext';
import { QUESTIONS } from '../../engine/gameReducer';
import { loadFactsHistory, saveFactsHistory, markFactSeen } from '../../utils/factsHistory';
import '../../styles/QuizFacts.css';

const FACTS = QUESTIONS.filter((q) => q.fact).map((q) => ({ id: q.id, fact: q.fact }));
const INTERVAL_MS = 8000;
const MAX_HISTORY = 50;

function pickNext(lastId) {
  const candidates = FACTS.length > 1 ? FACTS.filter((f) => f.id !== lastId) : FACTS;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

/** Rotating fact ticker. Reports each fact it shows, so the quiz can ask about it. */
const QuizFacts = () => {
  const { actions } = useGameContext();
  const [history, setHistory] = useState(() => loadFactsHistory());
  const historyRef = useRef(history);
  const reportRef = useRef(actions.factShown);
  useEffect(() => { reportRef.current = actions.factShown; }, [actions.factShown]);

  useEffect(() => {
    const show = () => {
      const current = historyRef.current;
      const pick = pickNext(current.at(-1)?.id);
      if (!pick) return;
      const next = [...current, { ...pick, shownAt: Date.now() }].slice(-MAX_HISTORY);
      historyRef.current = next;
      setHistory(next);
      saveFactsHistory(next);
      markFactSeen(pick.id);
      reportRef.current(pick.id);
    };

    const last = historyRef.current.at(-1);
    if (last) reportRef.current(last.id);
    else show();

    const timer = setInterval(show, INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  const lastFact = history.at(-1);

  return (
    <div className="quiz-facts">
      <div className="quiz-facts-label">Ciekawostka:</div>
      <div className="quiz-facts-text">{lastFact ? lastFact.fact : 'Brak ciekawostek'}</div>
    </div>
  );
};

export default QuizFacts;
