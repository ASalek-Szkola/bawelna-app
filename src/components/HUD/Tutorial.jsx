import { useEffect, useState } from 'react';
import { useGameContext } from '../../context/gameContext';
import { PHASE } from '../../engine/gameReducer';
import { loadTutorialDone, saveTutorialDone } from '../../utils/storage';
import '../../styles/Tutorial.css';

const STEPS = [
  'Wybierz wieżyczkę w sklepie po prawej (albo naciśnij 1).',
  'Kliknij pole obok ścieżki, żeby ją postawić. Zielone koło to jej zasięg.',
  'Gotowe? Kliknij „Rozpocznij falę” (albo spacja). Wrogowie idą od START do WYJŚCIA.',
];

/** Three hints for a first-time player, shown until the first wave starts. */
const Tutorial = () => {
  const { state, shopSelectedType } = useGameContext();
  const [skipped, setSkipped] = useState(false);

  const skip = () => {
    setSkipped(true);
    saveTutorialDone(true);
  };

  // Starting the first wave counts as finishing it, so a restart does not show it again.
  const waveStarted = state.phase !== PHASE.BUILD || state.wave > 1;
  useEffect(() => {
    if (waveStarted) saveTutorialDone(true);
  }, [waveStarted]);

  if (waveStarted || skipped || loadTutorialDone()) return null;

  let step = 0;
  if (shopSelectedType) step = 1;
  else if (state.towers.length > 0) step = 2;

  return (
    <div className="tutorial" role="status" aria-live="polite">
      <span className="tutorial-step">{step + 1}/{STEPS.length}</span>
      <span className="tutorial-text">{STEPS[step]}</span>
      <button className="tutorial-skip" onClick={skip}>Pomiń</button>
    </div>
  );
};

export default Tutorial;
