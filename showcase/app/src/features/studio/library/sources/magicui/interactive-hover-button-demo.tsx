import { useState } from 'react';
import { InteractiveHoverButton } from '../../vendor/magicui/interactive-hover-button';
export default function InteractiveHoverButtonDemo() {
  const [count, setCount] = useState(0);
  return <div className="s03-demo" data-s03="interactive-hover-button"><div className="s03-button-demo"><InteractiveHoverButton aria-label="查看灵感" onClick={() => setCount(count + 1)}>查看灵感</InteractiveHoverButton><p role="status">已查看 {count} 次 · 本地反馈</p></div></div>;
}
