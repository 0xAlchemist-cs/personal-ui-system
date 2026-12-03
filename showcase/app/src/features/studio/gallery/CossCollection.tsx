import { useState } from 'react';
import { Button } from './coss/button';
import { COSS_PAGE_CATALOG } from './catalog';
import { CossPageComponent } from './CossPageComponent';
import type { GallerySelectionControl } from './GalleryPage';

const docs = 'https://coss.com/ui/docs/components/';

export function CossCollection({ query, selection }: { query: string; selection?: GallerySelectionControl }) {
  const [progress, setProgress] = useState(40);
  const value = query.trim().toLowerCase();
  const shown = COSS_PAGE_CATALOG.filter(entry => [entry.id, entry.title, entry.purpose].some(text => text.toLowerCase().includes(value)));
  return <section aria-label="coss ui 组件">
    <div className="sg-results-heading"><p role="status">coss ui <span>{shown.length} 项本地示例</span></p><a href="https://coss.com/ui/docs" target="_blank" rel="noreferrer">浏览上游完整目录 ↗</a></div>
    {shown.length ? <div className="sg-gallery-grid sg-coss-collection">{shown.map(entry => {
      const title = entry.title.replace(/^coss /, '');
      const picked = selection?.items.some(item => item.componentId === entry.id) ?? false;
      return <article key={entry.id} className="sg-coss-sample">
        <div className="sg-coss-demo">{entry.id === 'coss/progress' ? <div className="sg-coss-demo-stack">
          <CossPageComponent id={entry.id} props={{ ...entry.defaults, value: progress }} />
          <Button size="sm" variant="outline" onClick={() => setProgress(current => current === 100 ? 0 : Math.min(100, current + 20))}>{progress === 100 ? '重新开始' : '推进进度'}</Button>
        </div> : <CossPageComponent id={entry.id} props={entry.defaults} />}</div>
        <header>
          <h2>{title}</h2>
          <a href={docs + entry.id.slice(5)} target="_blank" rel="noreferrer" aria-label={`打开 ${title} 源码文档`}>文档 ↗</a>
          <p>{entry.purpose}</p>
          <span className="sg-card-capability">可加入页面</span>
        </header>
        {selection && <Button className="sg-coss-use" variant="outline" aria-pressed={picked} aria-label={`${picked ? '取消选用' : '选用'} ${entry.title}`} onClick={() => selection.onToggleDefault(entry)}>{picked ? '已选用' : '加入页面'}</Button>}
      </article>;
    })}</div> : <p className="sg-empty">没有找到这个组件，试试其它名称。</p>}
  </section>;
}
