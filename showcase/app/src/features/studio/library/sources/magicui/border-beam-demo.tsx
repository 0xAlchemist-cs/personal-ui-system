import { useState } from 'react';
import { BorderBeam } from '../../vendor/magicui/border-beam';
import { useReducedMotion } from './use-reduced-motion';
export default function BorderBeamDemo() {
  const reduce=useReducedMotion(),[count,setCount]=useState(0);
  return <section data-effect="border-beam" className="relative w-full max-w-md overflow-hidden rounded-2xl border p-10 text-center"><h2 className="text-3xl font-semibold">Focus on the edge</h2><p className="my-6">沿真实CSS offset-path绕行的渐变边框光束</p><button className="rounded-lg border px-5 py-3" onClick={()=>setCount(v=>v+1)}>确认 {count}</button><BorderBeam size={100} duration={4} borderWidth={2} colorFrom="#f59e0b" colorTo="#8b5cf6" {...(reduce?{transition:{repeat:0,duration:0}}:{})}/></section>;
}
