import { Globe } from '../../vendor/magicui/globe';
import { useReducedMotion } from './use-reduced-motion';
export default function GlobeDemo() {
 const reduce=useReducedMotion();
 return <section data-effect="globe" className="relative h-[440px] w-full max-w-lg overflow-hidden rounded-2xl bg-slate-950 text-center text-white"><h2 className="relative z-10 pt-5 text-2xl font-semibold">Connected places</h2><Globe paused={reduce} className="top-14! bottom-auto! w-[min(80%,360px)]!"/><p className="absolute inset-x-0 bottom-4 text-sm">{reduce?'真实WebGL静态帧，渲染循环已停':'真实WebGL地球 · 拖动旋转'}</p></section>;
}
