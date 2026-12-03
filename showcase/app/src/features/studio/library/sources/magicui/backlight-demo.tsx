import { useEffect, useRef } from 'react';
import { Backlight } from '../../vendor/magicui/backlight';
import clip from './assets/studio-light-loop.webm';
import poster from './assets/studio-landscape.svg';
import { useReducedMotion } from './use-reduced-motion';
export default function BacklightDemo() {
  const reduce = useReducedMotion();
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (reduce) video.current?.pause(); }, [reduce]);
  return <div className="s03-demo" data-s03="backlight"><figure className="s03-media-card"><Backlight blur={24}><video ref={video} src={clip} poster={poster} autoPlay={!reduce} muted loop playsInline controls aria-label="原创光影循环视频" /></Backlight><figcaption>让画面溢出一道光。原创本地视频，无外部请求。</figcaption></figure></div>;
}
