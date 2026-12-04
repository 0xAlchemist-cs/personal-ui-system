import { ShineBorder } from "../../vendor/magicui/shine-border";

export default function ShineBorderDemo() {

  return <div className="s03-demo" data-s03="shine-border"><div className="s03-card"><ShineBorder borderWidth={2} duration={8} shineColor={['#A07CFE','#FE8FB5','#FFBE7B']} /><p className="demo-eyebrow">A BRIGHTER EDGE</p><h2>给想法<br />一道光。</h2><p>高光是背景，内容始终可读。</p></div></div>;
}
