import { useState } from 'react';
import { BlurFade } from '../../vendor/magicui/blur-fade';
import { useReducedMotion } from './use-reduced-motion';
import landscape from './assets/studio-landscape.svg';
export default function BlurFadeDemo() {
  const reduce = useReducedMotion();
  const [iteration, setIteration] = useState(0);
  return <section className="w-full max-w-xl text-center"><div data-effect="blur-fade"><BlurFade key={iteration} duration={reduce ? 0 : 0.9} delay={0.2} offset={22} blur="10px" initial={reduce ? false : 'hidden'}><img src={landscape} alt="本地原创几何山景" className="w-full rounded-2xl" /></BlurFade></div><button className="mt-6 rounded-lg border px-5 py-3" onClick={() => setIteration(v => v + 1)}>重播淡入</button></section>;
}
