import { useState } from 'react';
import { HyperText } from '../../vendor/magicui/hyper-text';
import { useReducedMotion } from './use-reduced-motion';
export default function HyperTextDemo() {
  const reduce = useReducedMotion();
  const [iteration, setIteration] = useState(0);
  return <section className="text-center"><div data-effect="hyper-text">{reduce ? <p className="py-2 font-mono text-4xl font-bold">BUILD REAL</p> : <HyperText key={iteration} duration={1200} animateOnHover characterSet={['0', '1', 'A', 'B', 'C']}>BUILD REAL</HyperText>}</div><button className="mt-8 rounded-lg border px-5 py-3" onClick={() => setIteration(v => v + 1)}>重播字符解码</button><p className="mt-5 text-sm">悬停标题或用按钮重新触发</p></section>;
}
