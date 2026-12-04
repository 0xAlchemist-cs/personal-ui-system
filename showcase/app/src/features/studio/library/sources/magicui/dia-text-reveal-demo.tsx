import { useState } from 'react';
import { DiaTextReveal } from '../../vendor/magicui/dia-text-reveal';
export default function DiaTextRevealDemo() {
 const [iteration,setIteration]=useState(0);
 return <section data-effect="dia-text-reveal" className="text-center"><div className="text-5xl font-semibold"><DiaTextReveal key={iteration} text="Reveal the idea" colors={['#A97CF8','#F38CB8','#FDCC92']} duration={2} textColor="var(--effect-foreground)" startOnView={false}/></div><button className="mt-8 rounded-lg border px-5 py-3" onClick={()=>setIteration(v=>v+1)}>重播彩带揭示</button></section>;
}
