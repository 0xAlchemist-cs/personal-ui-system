import { useState } from 'react';
import { NumberTicker } from '../../vendor/magicui/number-ticker';
import { useReducedMotion } from './use-reduced-motion';
export default function NumberTickerDemo() {
  const reduce = useReducedMotion();
  const [iteration, setIteration] = useState(0);
  return <section className="text-center"><p className="mb-6 text-sm">本地演示目标值，不是业务统计</p><div data-effect="number-ticker"><NumberTicker key={iteration} value={1280.5} startValue={reduce ? 1280.5 : 0} decimalPlaces={1} className="text-6xl font-semibold" /></div><button className="mt-8 rounded-lg border px-5 py-3" onClick={() => setIteration(v => v + 1)}>重播计数</button></section>;
}
