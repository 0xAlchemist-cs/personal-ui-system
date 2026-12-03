import { Marquee } from '../../vendor/magicui/marquee';
const notes = ['让内容先说话。', '把交互做真实。', '留下清楚的下一步。'];
export default function MarqueeDemo() {
  return <div className="s03-demo" data-s03="marquee"><div className="s03-marquee"><Marquee pauseOnHover repeat={3} className="[--duration:12s]">{notes.map((note, index) => <article key={note}><span>0{index + 1}</span><h2>{note}</h2></article>)}</Marquee><p>指针移入暂停；减少动态效果时静态呈现。</p></div></div>;
}
