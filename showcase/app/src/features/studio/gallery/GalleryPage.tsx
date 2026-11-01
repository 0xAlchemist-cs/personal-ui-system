import { Button } from 'antd';
import { useRef, useState } from 'react';
import type { CatalogEntry } from './catalog';
import { CATALOG, filterCatalog, SCENES } from './catalog';
import { ComponentDetail } from './ComponentDetail';
import type { GallerySelection } from './ComponentDetail';
import './gallery.css';

function GalleryCard({ entry, open, coverBase }: { entry: CatalogEntry; open: (id: string, trigger: HTMLButtonElement) => void; coverBase: string }) {
  const [broken, setBroken] = useState(false);
  return <article className="sg-card"><button className="sg-card-open" onClick={e => open(entry.id, e.currentTarget)} aria-label={`预览${entry.title} ${entry.id}`}>
    <div className="sg-card-image">{broken ? <div className="sg-cover-error"><strong>封面暂不可用</strong><span>打开真实预览 →</span></div> : <img src={`${coverBase}/${entry.id}.png`} alt="" width={640} height={400} loading="lazy" onError={() => setBroken(true)} />}</div>
    <div className="sg-card-heading"><h2>{entry.title}</h2><span aria-hidden="true">↗</span></div><code>{entry.id}</code>
  </button><p>{entry.purpose}</p><div className="sg-card-tags"><span>{entry.level === 'primitive' ? '基础控件' : '功能区'}</span><span>{entry.scenes.map(scene => SCENES[scene]).join(' / ')}</span></div></article>;
}

export function GalleryPage({ onAdd, coverBase = '/studio-covers' }: { onAdd: (event: GallerySelection) => void; coverBase?: string }) {
  const [keyword, setKeyword] = useState('');
  const [level, setLevel] = useState('all');
  const [scene, setScene] = useState('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const results = filterCatalog(keyword, level, scene);
  const clear = () => { setKeyword(''); setLevel('all'); setScene('all'); };
  return <main className="sg-gallery"><header className="sg-gallery-header"><span className="sg-eyebrow">PERSONAL UI SYSTEM / 组件目录</span><div className="sg-heading-row"><h1>先体验，再选择。</h1><span className="sg-total">{CATALOG.length} 个真实起点</span></div><p>从基础控件到完整功能区。浏览真实封面，打开预览，找到适合当前任务的组件。</p></header>
    <section className="sg-filters" aria-label="图库筛选"><label className="sg-search">搜索组件<input type="search" placeholder="名称、用途或 ID" value={keyword} onChange={e => setKeyword(e.target.value)} /></label><label>类别<select value={level} onChange={e => setLevel(e.target.value)}><option value="all">全部类别</option><option value="primitive">基础控件</option><option value="section">功能区</option></select></label><label>使用场景<select value={scene} onChange={e => setScene(e.target.value)}><option value="all">全部场景</option>{Object.entries(SCENES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><Button onClick={clear}>清除筛选</Button></section>
    <div className="sg-results-heading"><p role="status">显示 {results.length} / 36 项</p><span>封面：Minimal SaaS · 详情支持三套预设</span></div>
    {results.length ? <div className="sg-gallery-grid">{results.map(entry => <GalleryCard key={entry.id} entry={entry} coverBase={coverBase} open={(id, element) => { trigger.current = element; setClosing(false); setSelected(id); }} />)}</div> : <section className="sg-empty"><h2>没有匹配的组件</h2><p>试试更短的关键词，或清除类别与场景条件。</p><Button type="primary" onClick={clear}>清除全部筛选</Button></section>}
    {selected && <ComponentDetail key={selected} componentId={selected} onAdd={onAdd} onClose={() => setClosing(true)} onAfterClose={() => { if (closing) { setSelected(null); trigger.current?.focus(); } }} />}
  </main>;
}
