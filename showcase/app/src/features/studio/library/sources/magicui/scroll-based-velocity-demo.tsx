import { ScrollVelocityContainer, ScrollVelocityRow } from '../../vendor/magicui/scroll-based-velocity';
import { useReducedMotion } from './use-reduced-motion';
export default function ScrollBasedVelocityDemo() {
 const reduce=useReducedMotion();
 return <section data-effect="scroll-based-velocity" className="w-full min-w-0 max-w-full self-start overflow-hidden"><div className="flex h-[480px] flex-col items-center justify-center gap-8 overflow-hidden"><h2 className="text-center text-sm tracking-widest">SCROLL TO CHANGE THE PACE</h2>{reduce?<p className="text-4xl font-semibold">Design · Build · Share</p>:<ScrollVelocityContainer className="text-5xl font-semibold"><ScrollVelocityRow baseVelocity={16} direction={1}><span className="px-6">Design · Build · Share</span></ScrollVelocityRow><ScrollVelocityRow baseVelocity={16} direction={-1}><span className="px-6">Ideas into interfaces</span></ScrollVelocityRow></ScrollVelocityContainer>}</div><div className="mx-auto flex h-[1000px] max-w-lg flex-col justify-center rounded-2xl border p-10"><h2 className="text-3xl font-semibold">继续滚动</h2><p className="mt-6">移动速度会影响上方文字的方向与速度；减少动态效果时保留静态文字。</p></div></section>;
}
