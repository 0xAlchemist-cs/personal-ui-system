import { useState } from 'react';
import { SmoothCursor } from '../../vendor/magicui/smooth-cursor';
import { useReducedMotion } from './use-reduced-motion';
export default function SmoothCursorDemo() {
  const reduce=useReducedMotion(),[count,setCount]=useState(0);
  return <section data-effect="smooth-cursor" className="flex h-80 w-full max-w-xl flex-col items-center justify-center rounded-2xl border"><h2 className="text-3xl font-semibold">Follow the motion</h2><p className="my-6">{reduce?'减少动态效果：保留原生指针':'移动鼠标观察真实spring位置、方向与缩放'}</p><button className="rounded-lg border px-5 py-3" onClick={()=>setCount(v=>v+1)}>确认 {count}</button>{!reduce&&<SmoothCursor springConfig={{damping:45,stiffness:400,mass:1,restDelta:0.001}}/>}</section>;
}
