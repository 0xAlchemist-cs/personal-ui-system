import { AuroraText } from '../../vendor/magicui/aurora-text';

export default function AuroraTextDemo() {
  return <div className="aurora-demo">
    <p className="demo-eyebrow">A LITTLE MORE EXPRESSION</p>
    <h2>Ship <AuroraText colors={['#d12c8b', '#8b5cf6', '#2563eb']} speed={1}>beautiful</AuroraText><br />things.</h2>
    <p className="demo-caption">渐变随时间流动，文字始终可以被阅读和选择。</p>
  </div>;
}
