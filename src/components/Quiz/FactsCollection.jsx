import { useState } from 'react';
import { QUESTIONS } from '../../engine/gameReducer';
import { loadSeenFacts } from '../../utils/factsHistory';
import '../../styles/FactsCollection.css';

const FACTS = QUESTIONS.filter((q) => q.fact);
const TOPICS = [
  ['history', 'Historia'],
  ['cotton', 'Bawełna'],
];

/** Every fact in the game; the ones the player has not met yet stay hidden. */
const FactsCollection = ({ onClose }) => {
  // Read once per opening: the parent mounts this only while it is open.
  const [seen] = useState(() => loadSeenFacts());

  const found = FACTS.filter((f) => seen.has(f.id)).length;

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div
        className="settings-modal facts-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="facts-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-header">
          <div>
            <h2 id="facts-title">Ciekawostki</h2>
            <div className="facts-progress">
              Odkryte: {found} z {FACTS.length}. Nowe pojawiają się w pasku na dole i w quizie.
            </div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Zamknij" title="Zamknij">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="facts-content">
          {TOPICS.map(([topic, label]) => {
            const items = FACTS.filter((f) => f.topic === topic);
            if (items.length === 0) return null;
            return (
              <section key={topic}>
                <h3 className="facts-topic">{label}</h3>
                <ol className="facts-list">
                  {items.map((f) => (seen.has(f.id) ? (
                    <li key={f.id} className="fact-item">{f.fact}</li>
                  ) : (
                    <li key={f.id} className="fact-item fact-item--locked">
                      Jeszcze nieodkryta
                    </li>
                  )))}
                </ol>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FactsCollection;
