import { AnimatedGridPattern } from '../../vendor/magicui/animated-grid-pattern';
export default function AnimatedGridPatternDemo() {
  return <section data-effect="animated-grid-pattern" className="relative flex h-[440px] w-full max-w-3xl items-center justify-center overflow-hidden rounded-2xl border"><AnimatedGridPattern width={36} height={36} numSquares={24} maxOpacity={0.45} duration={1.3} repeatDelay={0.3} className="text-violet-500"/><div className="relative rounded-2xl bg-background/90 p-8 text-center"><p className="text-sm tracking-widest">STRUCTURE IN MOTION</p><h2 className="mt-4 text-4xl font-semibold">An evolving grid</h2></div></section>;
}
