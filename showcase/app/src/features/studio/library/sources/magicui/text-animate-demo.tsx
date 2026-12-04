import { useState } from 'react';
import { TextAnimate } from '../../vendor/magicui/text-animate';
import { useReducedMotion } from './use-reduced-motion';
export default function TextAnimateDemo() {
 const reduce=useReducedMotion(),[iteration,setIteration]=useState(0);
 return <section data-effect="text-animate" className="text-center"><div className="text-5xl font-semibold">{reduce?<p>Ideas into interfaces</p>:<TextAnimate key={iteration} animation="blurInUp" by="character" duration={1.2} startOnView={false} once>Ideas into interfaces</TextAnimate>}</div><button className="mt-8 rounded-lg border px-5 py-3" onClick={()=>setIteration(v=>v+1)}>重播逐字显现</button></section>;
}
