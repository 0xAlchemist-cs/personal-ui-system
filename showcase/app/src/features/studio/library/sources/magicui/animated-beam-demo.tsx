import { useRef } from 'react';
import { AnimatedBeam } from '../../vendor/magicui/animated-beam';
import { useReducedMotion } from './use-reduced-motion';
export default function AnimatedBeamDemo() {
 const containerRef=useRef<HTMLDivElement>(null),fromRef=useRef<HTMLDivElement>(null),toRef=useRef<HTMLDivElement>(null),reduce=useReducedMotion();
 return <section data-effect="animated-beam" className="w-full max-w-xl text-center"><h2 className="text-3xl font-semibold">Connect the dots</h2><div ref={containerRef} className="relative mt-10 flex h-56 items-center justify-between px-12"><div ref={fromRef} className="relative z-10 flex size-20 items-center justify-center rounded-full border bg-background font-semibold">想法</div><div ref={toRef} className="relative z-10 flex size-20 items-center justify-center rounded-full border bg-background font-semibold">界面</div><AnimatedBeam containerRef={containerRef} fromRef={fromRef} toRef={toRef} curvature={70} duration={reduce?0:2} repeat={reduce?0:Infinity} pathWidth={3} gradientStartColor="#f59e0b" gradientStopColor="#8b5cf6"/></div><p>真实测量两端元素，SVG曲线跟随尺寸</p></section>;
}
