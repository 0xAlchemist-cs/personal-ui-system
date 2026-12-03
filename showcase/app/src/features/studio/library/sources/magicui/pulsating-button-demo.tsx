import { PulsatingButton } from "../../vendor/magicui/pulsating-button";
import { useState } from "react";

export default function PulsatingButtonDemo() {
  const [count, setCount] = useState(0);
  return <div className="s03-demo" data-s03="pulsating-button"><div className="s03-button-demo"><PulsatingButton pulseColor="#8b5cf6" duration="1.5s" distance="8px" variant="pulse" onClick={() => setCount(count + 1)}>记录这一刻</PulsatingButton><p role="status">已执行 {count} 次 · 仅本次预览</p></div></div>;
}
