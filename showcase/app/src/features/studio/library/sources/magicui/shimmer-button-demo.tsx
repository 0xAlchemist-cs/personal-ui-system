import { ShimmerButton } from "../../vendor/magicui/shimmer-button";
import { useState } from "react";

export default function ShimmerButtonDemo() {
  const [count, setCount] = useState(0);
  return <div className="s03-demo" data-s03="shimmer-button"><div className="s03-button-demo"><ShimmerButton shimmerColor="#ffffff" shimmerDuration="3s" background="#171719" borderRadius="100px" onClick={() => setCount(count + 1)}>开启新的想法</ShimmerButton><p role="status">已执行 {count} 次 · 仅本次预览</p></div></div>;
}
