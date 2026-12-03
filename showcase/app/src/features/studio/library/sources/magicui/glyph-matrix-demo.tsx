import { GlyphMatrix } from '../../vendor/magicui/glyph-matrix';
import { useReducedMotion } from './use-reduced-motion';
export default function GlyphMatrixDemo() {
 const reduce=useReducedMotion();
 return <section data-effect="glyph-matrix" className="relative h-[440px] w-full max-w-3xl overflow-hidden rounded-2xl bg-slate-950"><GlyphMatrix paused={reduce} glyphs="01+*<>=" cellSize={18} mutationRate={0.08} interval={100} fadeBottom={0.55} color="#a78bfa"/><div className="pointer-events-none absolute inset-0 flex items-center justify-center"><h2 className="rounded-xl bg-slate-950/85 p-6 text-4xl font-semibold text-white">Signals in the matrix</h2></div></section>;
}
