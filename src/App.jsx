import { useEffect, useState, useMemo } from "react";
import GameInfo from "./components/HUD/GameInfo";
import GameBoard from "./components/Board/GameBoard";
import TowerInfo from "./components/TowerPanel/TowerInfo";
import WaveManager from "./components/HUD/WaveManager";
import TowerShop from "./components/TowerPanel/TowerShop";
import "./styles/layout.css";
import Quiz from "./components/Quiz/Quiz";
import QuizFacts from "./components/Quiz/QuizFacts";
import SettingsMenu from "./components/Settings/SettingsMenu";
import GameOverOverlay from "./components/HUD/GameOverOverlay";
import Toast from "./components/common/Toast";
import GameContext from "./context/gameContext";
import mapsConfig from "./config/mapsConfig.json";
import { FINAL_WAVE } from "./config/gameConstants";
import { PHASE } from "./engine/gameReducer";
import useBoardScaling from "./hooks/useBoardScaling";
import useGame from "./hooks/useGame";

const App = () => {
  const [selectedMapId, setSelectedMapId] = useState(mapsConfig[0].id);
  const currentMapData = useMemo(
    () => mapsConfig.find((m) => m.id === selectedMapId) || mapsConfig[0],
    [selectedMapId],
  );

  const boardScale = useBoardScaling(currentMapData.board);

  const [difficulty, setDifficulty] = useState("Easy");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [altGraphics, setAltGraphics] = useState(false);
  const [disableQuiz, setDisableQuiz] = useState(false);
  const [autoStartNextWave, setAutoStartNextWave] = useState(false);

  const { game, snapshot } = useGame({
    mapData: currentMapData,
    difficulty,
    quizEnabled: !disableQuiz,
    autoStart: autoStartNextWave,
  });
  const { state, actions } = game;

  const [theme, setTheme] = useState(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    }
    return "light";
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e) => setTheme(e.matches ? "dark" : "light");
    if (mq.addEventListener) mq.addEventListener("change", handler);
    else mq.addListener(handler);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", handler);
      else mq.removeListener(handler);
    };
  }, []);

  const hasProgress = state.wave > 1 || state.towers.length > 0;

  const handleDifficultyChange = (newDifficulty) => {
    setDifficulty(newDifficulty);
    actions.reset();
  };

  const handleMapChange = (newMapId) => {
    setSelectedMapId(newMapId);
    actions.reset();
  };

  return (
    <GameContext.Provider value={game}>
      <div className={`app ${theme === "dark" ? "dark-theme" : "light-theme"}`}>
        <aside className="left-panel panel">
          <div className="panel-section">
            <GameInfo />
          </div>
          <div className="panel-section">
            <WaveManager
              snapshot={snapshot}
              autoStartNextWave={autoStartNextWave}
              onAutoStartChange={setAutoStartNextWave}
            />
          </div>
          <div className="sidebar-footer">
            <button
              className="settings-btn"
              onClick={() => setIsSettingsOpen(true)}
              title="Ustawienia"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
            </button>
          </div>
        </aside>

        <main className="center-panel">
          <div className="center-inner">
            <div className="center-board-area">
              <div
                className="game-board-wrapper"
                style={{
                  width: currentMapData.board.width * boardScale,
                  height: currentMapData.board.height * boardScale,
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
                    snapshot={snapshot}
                    scale={boardScale}
                    altGraphics={altGraphics}
                  />
                </div>
              </div>
            </div>

            <div className="bottom-ticker">
              {!disableQuiz && <QuizFacts />}
            </div>
          </div>
        </main>

        <aside className="right-panel panel">
          {game.selectedTower ? <TowerInfo /> : <TowerShop altGraphics={altGraphics} />}
        </aside>

        <Quiz key={state.quizQuestion?.id ?? "none"} />

        {state.phase === PHASE.VICTORY && (
          <GameOverOverlay
            title="Zwycięstwo!"
            message={`Obroniłeś się przez wszystkie ${FINAL_WAVE} fal.`}
            onPlayAgain={actions.reset}
            secondaryAction={{ label: "Graj dalej (tryb nieskończony)", onClick: actions.continueEndless }}
          />
        )}

        {state.phase === PHASE.GAME_OVER && (
          <GameOverOverlay
            title="Przegrana"
            message={`Bawełna przedarła się na fali ${state.wave}.`}
            onPlayAgain={actions.reset}
          />
        )}

        <Toast notice={state.notice} />

        <SettingsMenu
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          difficulty={difficulty}
          onDifficultyChange={handleDifficultyChange}
          theme={theme}
          onThemeToggle={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          hasProgress={hasProgress}
          onRestart={actions.reset}
          maps={mapsConfig}
          selectedMapId={selectedMapId}
          onMapChange={handleMapChange}
          altGraphics={altGraphics}
          onAltGraphicsToggle={() => setAltGraphics((v) => !v)}
          disableQuiz={disableQuiz}
          onDisableQuizToggle={() => setDisableQuiz((v) => !v)}
        />
      </div>
    </GameContext.Provider>
  );
};

export default App;
