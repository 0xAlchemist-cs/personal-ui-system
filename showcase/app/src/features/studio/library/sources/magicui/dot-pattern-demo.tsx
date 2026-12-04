import { DotPattern } from '../../vendor/magicui/dot-pattern';
import { useReducedMotion } from './use-reduced-motion';
export default function DotPatternDemo() {
  const reduce=useReducedMotion();
  return <section data-effect="dot-pattern" className="relative flex h-[440px] w-full max-w-3xl items-center justify-center overflow-hidden rounded-2xl border"><DotPattern width={28} height={28} cr={2.5} glow={!reduce} className="text-violet-500" /><div className="relative rounded-xl bg-background/85 p-8 text-center"><h2 className="text-4xl font-semibold">A field of ideas</h2><p className="mt-4">{reduce?'静态圆点布局':'真实SVG圆点渐明渐暗'}</p></div></section>;
}
