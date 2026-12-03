import { useState } from 'react';
import { AnimatedList } from '../../vendor/magicui/animated-list';
import { useReducedMotion } from './use-reduced-motion';
const messages=['草图已整理','组件已连接','预览已准备'];
export default function AnimatedListDemo() {
  const reduce=useReducedMotion(),[iteration,setIteration]=useState(0);
  const cards=messages.map((text,i)=><article key={text} data-list-card className="flex items-center gap-4 rounded-2xl border bg-background p-6"><span className="flex size-10 items-center justify-center rounded-xl bg-violet-600 text-white">0{i+1}</span><div><h2 className="font-semibold">{text}</h2><p className="mt-1 text-sm">本地演示通知 · 非联网事件</p></div></article>);
  return <section data-effect="animated-list" className="w-full max-w-md">{reduce?<div className="space-y-4">{cards}</div>:<AnimatedList key={iteration} delay={900}>{cards}</AnimatedList>}<button className="mt-6 rounded-lg border px-5 py-3" onClick={()=>setIteration(v=>v+1)}>重播通知序列</button></section>;
}
