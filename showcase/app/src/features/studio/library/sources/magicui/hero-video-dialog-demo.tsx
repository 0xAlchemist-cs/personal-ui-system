import { HeroVideoDialog } from '../../vendor/magicui/hero-video-dialog';
import { useReducedMotion } from './use-reduced-motion';
import thumbnail from './assets/studio-landscape.svg';
import video from './assets/studio-light-loop.webm';
export default function HeroVideoDialogDemo() {
 const reduce=useReducedMotion();
 return <section data-effect="hero-video-dialog" className="w-full max-w-2xl text-center"><HeroVideoDialog animationStyle={reduce?'fade':'from-center'} videoSrc={video} thumbnailSrc={thumbnail} thumbnailAlt="播放本地原创动态光场"/><p className="mt-6">本地原创短片 · 无外部播放器或跟踪请求</p></section>;
}
