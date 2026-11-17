import { resolveSprite } from '../../utils/assetUtils';

/** Sprite image; with altGraphics it uses the "-alt" sprite when one exists. */
const GameImage = ({ src, alt = '', altGraphics = false, size, className = '', style = {}, ...rest }) => (
  <img
    src={resolveSprite(src, altGraphics)}
    alt={alt}
    className={className}
    style={{ display: 'block', ...(size ? { width: size, height: size } : {}), ...style }}
    {...rest}
  />
);

export default GameImage;
