import { FlickeringGrid } from '../../vendor/magicui/flickering-grid';
import { useReducedMotion } from './use-reduced-motion';
export default function FlickeringGridDemo() {
 const reduce=useReducedMotion();
 return <section data-effect="flickering-grid" className="relative h-[440px] w-full max-w-3xl overflow-hidden rounded-2xl border"><FlickeringGrid paused={reduce} squareSize={5} gridGap={7} color="#8b5cf6" maxOpacity={0.65} flickerChance={0.4}/><div className="pointer-events-none absolute inset-0 flex items-center justify-center"><h2 className="rounded-xl bg-background/90 p-6 text-4xl font-semibold">A living grid</h2></div></section>;
}
