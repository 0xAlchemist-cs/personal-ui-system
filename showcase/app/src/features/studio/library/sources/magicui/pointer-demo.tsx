import { useState } from 'react';
import { Pointer } from '../../vendor/magicui/pointer';
import { useReducedMotion } from './use-reduced-motion';
export default function PointerDemo() {
  const reduce=useReducedMotion(),[count,setCount]=useState(0);
  return <section data-effect="pointer" className="relative flex h-80 w-full max-w-xl flex-col items-center justify-center rounded-2xl border"><h2 className="text-3xl font-semibold">Your local pointer</h2><p className="my-6">{reduce?'减少动态效果：保留原生指针':'在卡片内移动；离开后恢复原生指针'}</p><button className="rounded-lg border px-5 py-3" onClick={()=>setCount(v=>v+1)}>键盘也可确认 {count}</button>{!reduce&&<Pointer><span data-cursor="pointer" className="rounded-full bg-violet-600 px-3 py-2 text-sm text-white">EXPLORE ↗</span></Pointer>}</section>;
}
