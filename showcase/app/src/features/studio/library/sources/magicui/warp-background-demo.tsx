import { WarpBackground } from '../../vendor/magicui/warp-background';
import { useReducedMotion } from './use-reduced-motion';
export default function WarpBackgroundDemo() {
  const reduce=useReducedMotion();
  return <section data-effect="warp-background" className="w-full max-w-3xl"><WarpBackground className="flex h-[440px] items-center justify-center p-8" perspective={120} beamsPerSide={reduce?0:3} beamSize={5} beamDuration={2} beamDelayMax={0.5} gridColor="rgba(139,92,246,0.25)"><div className="rounded-2xl border bg-background/95 p-8 text-center"><p className="text-sm">FOUR SIDES · ONE VIEW</p><h2 className="mt-4 text-4xl font-semibold">Through the grid</h2><p className="mt-5">{reduce?'静态透视网格':'四侧真实motion光束'}</p></div></WarpBackground></section>;
}
