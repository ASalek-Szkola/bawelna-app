import { useEffect, useState, useMemo, useRef } from "react";
import useSettings from "./hooks/useSettings";
import { waves } from "./utils/plural";
import { loadBestWaves, recordBestWave, bestWaveKey } from "./utils/storage";
import GameInfo from "./components/HUD/GameInfo";
import GameBoard from "./components/Board/GameBoard";
import TowerInfo from "./components/TowerPanel/TowerInfo";
import WaveManager, { WaveControls } from "./components/HUD/WaveManager";
import TowerShop from "./components/TowerPanel/TowerShop";
import "./styles/layout.css";
import Quiz from "./components/Quiz/Quiz";
import QuizFacts from "./components/Quiz/QuizFacts";
import QuizSummary from "./components/Quiz/QuizSummary";
import SettingsMenu from "./components/Settings/SettingsMenu";
import GameOverOverlay from "./components/HUD/GameOverOverlay";
import Toast from "./components/common/Toast";
import Tutorial from "./components/HUD/Tutorial";
import FactsCollection from "./components/Quiz/FactsCollection";
import GameContext from "./context/gameContext";
import mapsConfig from "./config/mapsConfig.json";
import { FINAL_WAVE } from "./config/gameConstants";
import { PHASE } from "./engine/gameReducer";
import useBoardScaling, { BOARD_BORDER } from "./hooks/useBoardScaling";
import useGame from "./hooks/useGame";
import useHotkeys from "./hooks/useHotkeys";
import useSoundEffects from "./hooks/useSoundEffects";

const App = () => {
  const { settings, updateSettings, theme, themeFollowsSystem } = useSettings();
  const { difficulty, altGraphics, quizEnabled, autoStart, sound } = settings;

  const currentMapData = useMemo(
    () => mapsConfig.find((m) => m.id === settings.mapId) || mapsConfig[0],
    [settings.mapId],
  );

  const boardAreaRef = useRef(null);
  const boardScale = useBoardScaling(currentMapData.board, boardAreaRef);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFactsOpen, setIsFactsOpen] = useState(false);

  const game = useGame({ mapData: currentMapData, difficulty, quizEnabled, autoStart });
  const { state, actions } = game;

  // Best results: the stored table, plus the run in progress for this map and difficulty.
  const [storedBest, setStoredBest] = useState(() => loadBestWaves());
  const wavesCleared = state.wave - 1;
  useEffect(() => {
    if (wavesCleared > 0) recordBestWave(currentMapData.id, difficulty, wavesCleared);
  }, [wavesCleared, currentMapData.id, difficulty]);
  const bestFor = (mapId, diff) => {
    const stored = storedBest[bestWaveKey(mapId, diff)] ?? 0;
    return mapId === currentMapData.id && diff === difficulty ? Math.max(stored, wavesCleared) : stored;
  };

  useSoundEffects(game, sound);

  useHotkeys(game, {
    settingsOpen: isSettingsOpen || isFactsOpen,
    closeSettings: () => {
      setIsSettingsOpen(false);
      setIsFactsOpen(false);
    },
  });

  const hasProgress = state.wave > 1 || state.towers.length > 0;

  const restart = () => {
    setStoredBest(loadBestWaves());
    actions.reset();
  };

  const handleDifficultyChange = (newDifficulty) => {
    updateSettings({ difficulty: newDifficulty });
    restart();
  };

  const handleMapChange = (newMapId) => {
    updateSettings({ mapId: newMapId });
    restart();
  };

  const bestLine = `Rekord na tej mapie: ${waves(bestFor(currentMapData.id, difficulty))}.`;

  return (
    <GameContext.Provider value={game}>
      <div className={`app ${theme === "dark" ? "dark-theme" : "light-theme"}`}>
        <aside className="left-panel panel">
          <div className="left-panel-header">
            <h3 className="game-info-title">Stan gry</h3>
            <button
              className="settings-btn header-btn--push"
              onClick={() => updateSettings({ sound: !sound })}
              title={sound ? "Wycisz dźwięk" : "Włącz dźwięk"}
              aria-label="Dźwięk"
              aria-pressed={sound}
            >
              {sound ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              )}
            </button>
            <button
              className="settings-btn"
              onClick={() => setIsFactsOpen(true)}
              title="Ciekawostki"
              aria-label="Ciekawostki"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </button>
            <button
              className="settings-btn"
              onClick={() => setIsSettingsOpen(true)}
              title="Ustawienia"
              aria-label="Ustawienia"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
            </button>
          </div>
          <div className="panel-section panel-section--info">
            <GameInfo />
          </div>
          <div className="panel-section panel-section--wave">
            <WaveManager />
          </div>
          <div className="wave-controls-slot">
            <WaveControls
              autoStartNextWave={autoStart}
              onAutoStartChange={(value) => updateSettings({ autoStart: value })}
            />
          </div>
        </aside>

        <main className="center-panel">
          <div className="center-inner">
            <div className="center-board-area" ref={boardAreaRef}>
              <Tutorial />
              <div
                className="game-board-wrapper"
                style={{
                  // The wrapper's border sits inside its box, so add it or the board loses its right and bottom edge.
                  width: currentMapData.board.width * boardScale + BOARD_BORDER,
                  height: currentMapData.board.height * boardScale + BOARD_BORDER,
                }}
              >
                <div
                  style={{
                    width: currentMapData.board.width,
                    height: currentMapData.board.height,
                    transform: `scale(${boardScale})`,
                    transformOrigin: "top left",
                    position: "absolute",
                    top: 0,
                    left: 0,
                  }}
                >
                  <GameBoard
                    mapData={currentMapData}
                    scale={boardScale}
                    altGraphics={altGraphics}
                  />
                </div>
              </div>
            </div>

            {quizEnabled && (
              <div className="bottom-ticker">
                <QuizFacts />
              </div>
            )}
          </div>
        </main>

        <aside className="right-panel panel">
          {game.selectedTower ? <TowerInfo /> : <TowerShop altGraphics={altGraphics} />}
        </aside>

        <Quiz key={state.quizQuestion?.id ?? "none"} />

        {state.phase === PHASE.VICTORY && (
          <GameOverOverlay
            title="Zwycięstwo!"
            message={`Udało się odeprzeć wszystkie ${FINAL_WAVE} fal. ${bestLine}`}
            onPlayAgain={restart}
            secondaryAction={{ label: "Graj dalej (tryb nieskończony)", onClick: actions.continueEndless }}
          >
            <QuizSummary answers={state.answers} />
          </GameOverOverlay>
        )}

        {state.phase === PHASE.GAME_OVER && (
          <GameOverOverlay
            title="Przegrana"
            message={`Bawełna przedarła się na fali ${state.wave}. ${bestLine}`}
            onPlayAgain={restart}
          >
            <QuizSummary answers={state.answers} />
          </GameOverOverlay>
        )}

        <Toast notice={state.notice} />

        {isFactsOpen && <FactsCollection onClose={() => setIsFactsOpen(false)} />}

        <SettingsMenu
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          difficulty={difficulty}
          onDifficultyChange={handleDifficultyChange}
          theme={theme}
          onThemeToggle={() => updateSettings({ theme: theme === "dark" ? "light" : "dark" })}
          themeFollowsSystem={themeFollowsSystem}
          onUseSystemTheme={() => updateSettings({ theme: null })}
          hasProgress={hasProgress}
          onRestart={restart}
          maps={mapsConfig}
          selectedMapId={currentMapData.id}
          onMapChange={handleMapChange}
          bestFor={bestFor}
          altGraphics={altGraphics}
          onAltGraphicsToggle={() => updateSettings({ altGraphics: !altGraphics })}
          quizEnabled={quizEnabled}
          onQuizToggle={() => updateSettings({ quizEnabled: !quizEnabled })}
        />
      </div>
    </GameContext.Provider>
  );
};

export default App;
