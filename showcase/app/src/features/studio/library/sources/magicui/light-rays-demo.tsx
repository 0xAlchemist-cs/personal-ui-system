import { LightRays } from '../../vendor/magicui/light-rays';
import { useReducedMotion } from './use-reduced-motion';
export default function LightRaysDemo() {
  const reduce=useReducedMotion();
  return <section data-effect="light-rays" className="relative flex h-[440px] w-full max-w-3xl items-center justify-center overflow-hidden rounded-2xl bg-slate-950 text-white"><LightRays count={reduce?0:6} color="rgba(160, 210, 255, 0.65)" blur={18} speed={3} length="450px"/><div className="relative z-10 p-8 text-center"><p className="text-sm tracking-widest">AMBIENT LIGHT</p><h2 className="mt-5 text-5xl font-semibold">A softer horizon</h2><p className="mt-6">{reduce?'保留上游静态环境光，不创建光束循环':'真实motion光束从顶部舒展'}</p></div></section>;
}
