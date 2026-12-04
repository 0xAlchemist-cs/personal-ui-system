import { PixelImage } from '../../vendor/magicui/pixel-image';
import picture from './assets/studio-landscape.svg';
import { useReducedMotion } from './use-reduced-motion';
export default function PixelImageDemo() {
  const reduce = useReducedMotion();
  return <div className="s03-demo" data-s03="pixel-image"><figure className="s03-pixel"><div aria-hidden="true"><PixelImage src={picture} customGrid={{ rows: 4, cols: 6 }} pixelFadeInDuration={reduce ? 0 : 600} maxAnimationDelay={reduce ? 0 : 400} colorRevealDelay={reduce ? 0 : 700} grayscaleAnimation={!reduce} /></div><figcaption>从碎片，显现一幅原创几何风景。</figcaption></figure></div>;
}
