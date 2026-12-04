import { useState } from 'react';
import { TypingAnimation } from '../../vendor/magicui/typing-animation';
import { useReducedMotion } from './use-reduced-motion';
export default function TypingAnimationDemo() {
  const reduce = useReducedMotion();
  const [iteration, setIteration] = useState(0);
  return <section className="text-center"><div data-effect="typing-animation" className="text-4xl font-semibold">{reduce ? <span>从想法到真实界面</span> : <TypingAnimation key={iteration} duration={140} startOnView={false} cursorStyle="underscore">从想法到真实界面</TypingAnimation>}</div><button className="mt-8 rounded-lg border px-5 py-3" onClick={() => setIteration(v => v + 1)}>重新输入</button></section>;
}
