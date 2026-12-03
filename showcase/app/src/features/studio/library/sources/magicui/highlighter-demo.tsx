import { useState } from 'react';
import { Highlighter } from '../../vendor/magicui/highlighter';
import { useReducedMotion } from './use-reduced-motion';
export default function HighlighterDemo() {
 const reduce=useReducedMotion(),[iteration,setIteration]=useState(0);
 return <section data-effect="highlighter" className="max-w-xl text-center"><p key={iteration} className="text-4xl leading-loose">把<Highlighter action="underline" color="#f59e0b" strokeWidth={3} animationDuration={reduce?0:900}>重要的事</Highlighter><br/>用<Highlighter action="highlight" color="#c4b5fd" animationDuration={reduce?0:900}>真实笔触</Highlighter>标记。</p><button className="mt-8 rounded-lg border px-5 py-3" onClick={()=>setIteration(v=>v+1)}>重绘标记</button></section>;
}
