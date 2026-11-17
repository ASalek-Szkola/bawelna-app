import '../../styles/GameOverOverlay.css';

const GameOverOverlay = ({ title, message, onPlayAgain, secondaryAction = null, children = null }) => (
  <div className="end-overlay" role="dialog" aria-modal="true" aria-labelledby="end-overlay-title">
    <div className="end-dialog">
      <h2 id="end-overlay-title">{title}</h2>
      {message && <p className="end-message">{message}</p>}
      {children}
      <div className="end-actions">
        <button className="end-btn primary" onClick={onPlayAgain} autoFocus>
          Zagraj ponownie
        </button>
        {secondaryAction && (
          <button className="end-btn secondary" onClick={secondaryAction.onClick}>
            {secondaryAction.label}
          </button>
        )}
      </div>
    </div>
  </div>
);

export default GameOverOverlay;
