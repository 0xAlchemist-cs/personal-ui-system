import { RippleButton } from "../../vendor/magicui/ripple-button";
import { useState } from "react";

export default function RippleButtonDemo() {
  const [count, setCount] = useState(0);
  return <div className="s03-demo" data-s03="ripple-button"><div className="s03-button-demo"><RippleButton rippleColor="#ADD8E6" duration="600ms" onClick={() => setCount(count + 1)}>点一下，看看回响</RippleButton><p role="status">已执行 {count} 次 · 仅本次预览</p></div></div>;
}
