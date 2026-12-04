import { useState } from 'react';
import { DitherField, type DitherPattern } from '../../vendor/magicui/dither-field';
const ramp=['#c4b5fd','#8b5cf6','#4c1d95'] as const;
export default function DitherFieldDemo() {
 const [pattern,setPattern]=useState<DitherPattern>('horizon');
 return <section data-effect="dither-field" className="w-full max-w-3xl"><DitherField pattern={pattern} color={ramp} dotSize={2} intensity={0.9} speed={1} fps={30} interactive className="flex h-[440px] w-full flex-col items-center justify-center rounded-2xl border bg-background px-6 pb-24 text-center"><div className="max-w-xl rounded-2xl bg-background/90 p-6 backdrop-blur-sm"><h2 className="text-3xl font-semibold sm:text-4xl">Light, one dot at a time</h2><p className="mt-5">真实WebGL2双通道有序抖色 · {pattern}</p><button className="mt-6 rounded-full border bg-background px-5 py-3" onClick={()=>setPattern(v=>v==='horizon'?'waves':'horizon')}>切换光场</button></div></DitherField></section>;
}
