import { useState } from 'react';
import { ShinyButton } from '../../vendor/magicui/shiny-button';
import { useReducedMotion } from './use-reduced-motion';
export default function ShinyButtonDemo() {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(0);
  return <section className="text-center"><div data-effect="shiny-button"><ShinyButton {...(reduce ? { initial: false, animate: { '--x': '100%', scale: 1 }, transition: { duration: 0, repeat: 0 }, whileTap: { scale: 1 } } : {})} onClick={() => setCount(v => v + 1)}>启动灵感</ShinyButton></div><p className="mt-8" aria-live="polite">已触发 {count} 次</p></section>;
}
