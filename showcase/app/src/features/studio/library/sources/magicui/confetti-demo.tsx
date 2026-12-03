import { useRef, useState } from 'react';
import { Confetti, type ConfettiRef } from '../../vendor/magicui/confetti';
import { Button } from '../../vendor/magicui/button';

export default function ConfettiDemo() {
  const ref = useRef<ConfettiRef>(null);
  const [count, setCount] = useState(0);
  const [firing, setFiring] = useState(false);
  const [feedback, setFeedback] = useState('由你触发，不自动播放。');
  return <div className="confetti-demo">
    <Confetti ref={ref} manualstart globalOptions={{ resize: true, useWorker: false }} options={{ particleCount: 110, spread: 75, origin: { y: 0.62 }, disableForReducedMotion: true }} className="confetti-canvas" aria-hidden="true" />
    <div className="confetti-content">
      <p className="demo-eyebrow">MAKE IT A MOMENT</p>
      <h2>值得庆祝的<br /><span>每一次完成。</span></h2>
      <Button className="demo-action" disabled={firing} onClick={async () => {
        setFiring(true); setCount(count + 1);
        setFeedback(matchMedia('(prefers-reduced-motion: reduce)').matches ? '庆祝已确认；减少动态效果已开启，不播放彩纸。' : '彩纸正在绽放。');
        try {
          await ref.current!.fire();
        } catch (error) {
          setFeedback(`未能播放彩纸：${error instanceof Error ? error.message : String(error)}。可以再试一次。`);
        } finally {
          setFiring(false);
        }
      }}>{firing ? '庆祝中…' : '点亮这一刻'} <span aria-hidden="true">↗</span></Button>
      <p className="demo-feedback" role="status">{feedback}{count > 0 && ` · 第 ${count} 次`}</p>
      <p className="reduce-hint">已遵循减少动态效果偏好：点击只显示确认。</p>
    </div>
  </div>;
}
