import { ProgressiveBlur } from '../../vendor/magicui/progressive-blur';
export default function ProgressiveBlurDemo() {
  return <div className="s03-demo" data-s03="progressive-blur"><div className="s03-scroll-wrap"><div className="s03-scroll" role="region" aria-label="可滚动的笔记" tabIndex={0}>{Array.from({ length: 12 }, (_, index) => <article key={index}><span>NOTE {String(index + 1).padStart(2, '0')}</span><h2>{['先理解内容', '再安排层次', '让反馈清楚'][index % 3]}</h2></article>)}</div><ProgressiveBlur position="bottom" height="40%" blurLevels={[0.5, 1, 2, 4, 8, 16, 32, 64]} /></div></div>;
}
