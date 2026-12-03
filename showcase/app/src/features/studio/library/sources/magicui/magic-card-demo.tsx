import { useState } from 'react';
import { useTheme } from 'next-themes';
import { MagicCard } from '../../vendor/magicui/magic-card';
import { Button } from '../../vendor/magicui/button';

export default function MagicCardDemo() {
  const { forcedTheme } = useTheme();
  const [saved, setSaved] = useState(false);
  return <div className="magic-demo">
    <MagicCard gradientColor={forcedTheme === 'dark' ? '#262626' : '#D9D9D955'} className="magic-demo-card">
      <div className="magic-card-content">
        <p className="demo-eyebrow">YOUR NEXT IDEA</p>
        <h2>下一次灵感，<br />从这里开始。</h2>
        <p className="demo-caption">将指针移过卡片，观察跟随光斑与边缘高光。</p>
        <form onSubmit={event => { event.preventDefault(); setSaved(true); }}>
          <label htmlFor="idea-name">给灵感起个名字</label>
          <input id="idea-name" name="idea" defaultValue="我的组件笔记" required onChange={() => setSaved(false)} />
          <Button type="submit" className="demo-action">保存这条灵感</Button>
          <p className="demo-feedback" role="status">{saved ? '已在本次预览中确认；不写入项目。' : '可以输入和点击，只有光感不是静态的。'}</p>
        </form>
      </div>
    </MagicCard>
  </div>;
}
