import { useState } from 'react';
import { Floating3DParticles } from '../../vendor/magicui/floating-3d-particles';
export default function Floating3DParticlesDemo() {
 const [drift,setDrift]=useState(0.8);
 return <section data-effect="floating-3d-particles" className="relative flex h-[440px] w-full max-w-3xl items-center justify-center overflow-hidden rounded-2xl bg-slate-950 text-white"><Floating3DParticles quantity={240} color="#a78bfa" size={4} opacity={0.45} drift={drift} depth={0.7}/><div className="relative z-10 text-center"><h2 className="text-4xl font-semibold">Depth without a scene</h2><p className="mt-5">真实Canvas2D透视投影 · {drift>0?'向上漂浮':'向下漂浮'}</p><button className="mt-6 rounded-lg border px-5 py-3" onClick={()=>setDrift(v=>-v)}>反转漂浮方向</button></div></section>;
}
