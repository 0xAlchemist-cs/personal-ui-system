import { Particles } from '../../vendor/magicui/particles';
import { useReducedMotion } from './use-reduced-motion';
export default function ParticlesDemo() {
 const reduce=useReducedMotion();
 return <section data-effect="particles" className="relative flex h-[440px] w-full max-w-3xl items-center justify-center overflow-hidden rounded-2xl bg-slate-950 text-white"><Particles paused={reduce} className="absolute inset-0" quantity={120} size={1.2} color="#c4b5fd" staticity={40} ease={60} vx={0.1} vy={-0.05}/><div className="pointer-events-none relative text-center"><h2 className="text-4xl font-semibold">A little gravity</h2><p className="mt-5">{reduce?'静态真实粒子，不创建RAF':'移动指针影响真实Canvas粒子'}</p></div></section>;
}
