const CoinIcon = ({ size = 14 }) => (
  <svg
    className="coin-icon"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    aria-label="monet"
    role="img"
    style={{ display: 'inline-block', verticalAlign: '-2px' }}
  >
    <circle cx="12" cy="12" r="10" fill="#e8b923" stroke="#b8860b" strokeWidth="2" />
    <circle cx="12" cy="12" r="5.5" fill="none" stroke="#b8860b" strokeWidth="1.5" />
  </svg>
);

export default CoinIcon;
