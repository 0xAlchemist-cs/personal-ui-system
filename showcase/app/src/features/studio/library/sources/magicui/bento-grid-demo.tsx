import { useState } from 'react';
import { FileText, Lightbulb } from 'lucide-react';
import { BentoCard, BentoGrid } from '../../vendor/magicui/bento-grid';
export default function BentoGridDemo() {
  const [message, setMessage] = useState('悬停卡片，或用 Tab 选择入口。');
  return <div className="s03-demo" data-s03="bento-grid"><div className="s03-bento"><BentoGrid className="grid-cols-1 auto-rows-[18rem] md:grid-cols-2"><BentoCard name="留住片刻" className="col-span-1" Icon={FileText} description="把零散记录，整理成下一步。" href="#bento-result" cta="打开本地说明" background={<div className="s03-bento-background">01 / NOTES</div>} onClick={() => setMessage('已打开笔记说明 · 仅本地反馈')} /><BentoCard name="连接灵感" className="col-span-1" Icon={Lightbulb} description="让新的想法，找到彼此的位置。" href="#bento-result" cta="查看本地灵感" background={<div className="s03-bento-background">02 / IDEAS</div>} onClick={() => setMessage('已打开灵感说明 · 仅本地反馈')} /></BentoGrid><p id="bento-result" role="status">{message}</p></div></div>;
}
