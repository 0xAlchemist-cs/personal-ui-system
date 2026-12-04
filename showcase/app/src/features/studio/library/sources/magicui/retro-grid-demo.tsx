import { useState } from 'react';
import { RetroGrid } from '../../vendor/magicui/retro-grid';
export default function RetroGridDemo() {
 const [angle,setAngle]=useState(65);
 return <section data-effect="retro-grid" className="relative flex h-[440px] w-full max-w-3xl flex-col items-center justify-center overflow-hidden rounded-2xl border bg-background"><RetroGrid angle={angle} cellSize={48} opacity={0.7} lightLineColor="#8b5cf6" darkLineColor="#c4b5fd"/><div className="relative z-10 text-center"><h2 className="bg-linear-to-b from-pink-500 to-violet-700 bg-clip-text text-5xl font-bold text-transparent">Future, in perspective</h2><p className="mt-5">真实WebGL透视网格 · {angle}°</p><button className="mt-6 rounded-lg border bg-background/90 px-5 py-3" onClick={()=>setAngle(v=>v===65?45:65)}>切换视角</button></div></section>;
}
