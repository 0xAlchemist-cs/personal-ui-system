import { RainbowButton } from "../../vendor/magicui/rainbow-button";
import { useState } from "react";

export default function RainbowButtonDemo() {
  const [count, setCount] = useState(0);
  return <div className="s03-demo" data-s03="rainbow-button"><div className="s03-button-demo"><RainbowButton variant="default" size="lg" onClick={() => setCount(count + 1)}>为想法加点颜色</RainbowButton><p role="status">已执行 {count} 次 · 仅本次预览</p></div></div>;
}
