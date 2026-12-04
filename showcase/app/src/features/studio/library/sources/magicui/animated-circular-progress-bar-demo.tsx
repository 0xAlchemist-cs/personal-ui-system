import { useEffect, useState } from 'react';
import { AnimatedCircularProgressBar } from '../../vendor/magicui/animated-circular-progress-bar';
import { useReducedMotion } from './use-reduced-motion';
export default function CircularProgressDemo() {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(25);
  useEffect(() => {
    if (reduce) return;
    const timer = setInterval(() => setValue(current => current >= 100 ? 0 : Math.min(100, current + 10)), 1200);
    return () => clearInterval(timer);
  }, [reduce]);
  return <div className="s03-demo" data-s03="animated-circular-progress-bar"><div className="s03-button-demo"><AnimatedCircularProgressBar value={value} min={0} max={100} gaugePrimaryColor="#7c3aed" gaugeSecondaryColor="#ddd6fe" /><button className="preview-button" onClick={() => setValue(current => Math.min(100, current + 10))}>手动推进 10</button><p>减少动态效果时只由你推进。</p></div></div>;
}
