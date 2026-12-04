import { useState } from 'react';
import { CoolMode } from '../../vendor/magicui/cool-mode';
import { useReducedMotion } from './use-reduced-motion';
const options = { particle: 'circle', size: 18, speedHorz: 3, speedUp: 12 };
export default function CoolModeDemo() {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(0);
  const button = <button className="preview-button" onClick={() => setCount(count + 1)}>按住，让灵感飞起来</button>;
  return <div className="s03-demo" data-s03="cool-mode"><div className="s03-button-demo">{reduce ? button : <CoolMode options={options}>{button}</CoolMode>}<p role="status">已确认 {count} 次{reduce ? ' · reduce：不创建粒子循环' : ' · 指针按住发射彩色圆点'}</p></div></div>;
}
