import { CossCollection } from './CossCollection';
import { PageSample } from './PageSample';
import type { PageSampleId } from './PageSample';
import { ArrowDown, ArrowUpRight, Search } from 'lucide-react';
import { Button } from './coss/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from './coss/input-group';
import { SegmentedControl, SegmentedControlItem } from './coss/segmented-control';
import { Sheet, SheetPopup, SheetHeader, SheetTitle, SheetDescription, SheetPanel, SheetFooter, SheetTrigger } from './coss/sheet';
import { useRef, useState } from 'react';
import type { CatalogEntry } from './catalog';
import { CATALOG, PAGE_CATALOG, filterCatalog, gridPatternBlock, SCENES } from './catalog';
import { ComponentDetail } from './ComponentDetail';
import type { GallerySelection } from './ComponentDetail';
import { EFFECT_CATEGORIES, filterEffects, magicuiEntries, type EffectEntry, type EffectFilter } from '../library/catalog';
import { EffectDetail } from '../library/EffectDetail';
import { getDefinition } from './registry';
import './gallery.css';
import './gallery-coss.css';

export type GallerySelectionControl = {
  items: readonly (GallerySelection & { id: string })[];
  onToggleDefault: (entry: CatalogEntry) => void;
  onRemove: (id: string) => void;
  onContinue: () => void;
  busy?: boolean;
};

function GalleryCard({ entry, open, coverBase, selection }: { entry: CatalogEntry; open: (id: string, trigger: HTMLButtonElement) => void; coverBase: string; selection?: GallerySelectionControl }) {
  const [broken, setBroken] = useState(false);
  const picked = selection?.items.some(item => item.componentId === entry.id && item.variantId === 'default') ?? false;
  return <article className="sg-card"><button className="sg-card-open" onClick={e => open(entry.id, e.currentTarget)} aria-label={`预览${entry.title} ${entry.id}`}>
    <div className="sg-card-image">{broken ? <div className="sg-cover-error"><strong>封面暂不可用</strong><span>打开真实预览 →</span></div> : <img src={`${coverBase}/${entry.id}.png`} alt="" width={640} height={400} loading="lazy" onError={() => setBroken(true)} />}</div>
    <div className="sg-card-heading"><h2>{entry.title}</h2><span className="sg-card-action" aria-hidden="true">试效果 →</span></div>
  </button><p>{entry.purpose}</p><div className="sg-card-tags"><span>{entry.level === 'primitive' ? '基础控件' : '功能区'}</span><span>{entry.scenes.map(scene => SCENES[scene]).join(' / ')}</span><span className="sg-card-capability">可加入页面 · 可复制提示词</span></div>{selection && <button type="button" className="sg-quick-select" aria-pressed={picked} aria-label={`${picked ? '取消选择' : '选择'}${entry.title}默认款`} onClick={() => selection.onToggleDefault(entry)}>{picked ? '✓ 已选默认款' : '＋ 选用默认款'}</button>}</article>;
}

function GridBlockSelection({ selection }: { selection: GallerySelectionControl }) {
  const picked = selection.items.some(item => item.componentId === gridPatternBlock.id);
  return <button type="button" className="sg-quick-select" aria-pressed={picked}
    onClick={() => selection.onToggleDefault(gridPatternBlock)}>{picked ? '✓ 已选浅网格标题区' : '＋ 选用浅网格标题区'}</button>;
}

function EffectCard({ entry, open, selection }: { entry: EffectEntry; open: (id: string, trigger: HTMLButtonElement) => void; selection?: GallerySelectionControl }) {
  const [broken, setBroken] = useState(false);
  return <article className="sg-card sg-effect-card"><button className="sg-card-open" onClick={e => open(entry.id, e.currentTarget)} aria-label={`预览${entry.title} ${entry.id}`}>
    <div className="sg-card-image">{broken ? <div className="sg-cover-error"><strong>封面暂不可用</strong><span>打开真实预览 →</span></div> : <img src={entry.cover} alt="" width={960} height={600} onError={() => setBroken(true)} />}</div>
    <div className="sg-card-heading"><h2>{entry.title}</h2><span className="sg-card-action" aria-hidden="true">试效果 →</span></div>
  </button><p>{entry.purpose}</p><div className="sg-card-tags"><span>Magic UI</span><span>{EFFECT_CATEGORIES[entry.category]}</span><span className="sg-card-capability">{entry.id === gridPatternBlock.id ? '可加入页面 · 可复制提示词' : '可复制提示词'}</span></div>
    {selection && entry.id === gridPatternBlock.id && <GridBlockSelection selection={selection} />}
  </article>;
}

const featuredEffect = magicuiEntries.find(entry => entry.id === 'magicui/globe');

export function GalleryPage({ onAdd, coverBase = `${import.meta.env.BASE_URL}studio-covers`, selection, onUsePageSample }: { onAdd: (event: GallerySelection) => void; coverBase?: string; selection?: GallerySelectionControl; onUsePageSample?: (id: PageSampleId) => Promise<void> }) {
  const [coss, setCoss] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [level, setLevel] = useState('all');
  const [scene, setScene] = useState('all');
  const [source, setSource] = useState('all');
  const [category, setCategory] = useState<EffectFilter['category']>('all');
  const [sampleLookup, setSampleLookup] = useState<{
    sampleTitle: string;
    componentTitle: string;
    previous: { coss: boolean; keyword: string; level: string; scene: string; source: string; category: EffectFilter['category'] };
  } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [selectionOpen, setSelectionOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement | null>(null);
  const browseButton = useRef<HTMLButtonElement | null>(null);
  const results = source !== 'magicui' && category === 'all' ? filterCatalog(keyword, level, scene) : [];
  const matchesGridBlock = filterCatalog('', level, scene, [gridPatternBlock]).length > 0;
  const allowedEffects = source === 'page' || level !== 'all' || scene !== 'all'
    ? magicuiEntries.filter(entry => entry.id === gridPatternBlock.id && matchesGridBlock) : magicuiEntries;
  const effects = source !== 'personal-ui' ? filterEffects(allowedEffects, { keyword, source: 'magicui', category }) : [];
  const total = CATALOG.length + magicuiEntries.length;
  const selectedEffect = magicuiEntries.find(entry => entry.id === selected);
  const clear = () => { setKeyword(''); setLevel('all'); setScene('all'); setSource('all'); setCategory('all'); };
  const browseSampleComponent = (id: string, sampleTitle: string, componentTitle: string) => {
    setSampleLookup({
      sampleTitle, componentTitle,
      previous: sampleLookup?.previous ?? { coss, keyword, level, scene, source, category },
    });
    clear();
    const isCoss = id.startsWith('coss/');
    setCoss(isCoss);
    setKeyword(isCoss ? id.slice(5) : id);
  };
  const restoreSampleFilters = () => {
    if (!sampleLookup) return;
    const previous = sampleLookup.previous;
    setCoss(previous.coss); setKeyword(previous.keyword); setLevel(previous.level);
    setScene(previous.scene); setSource(previous.source); setCategory(previous.category);
    setSampleLookup(null);
    searchInput.current?.focus();
  };
  const open = (id: string, element: HTMLButtonElement) => { trigger.current = element; setClosing(false); setSelected(id); };
  const afterClose = () => { if (closing) { setSelected(null); trigger.current?.focus(); } };
  return <main className={`sg-gallery sg-coss${selection ? ' sg-has-selection' : ''}`}>
    <header className="sg-coss-intro">
      <div className="sg-intro-copy">
        <p className="sg-coss-label">设计资源 / 组件库</p>
        <div className="sg-intro-title">
          <h1>组件库</h1>
          {onUsePageSample && featuredEffect && <button type="button" className="sg-feature-secondary" onClick={event => open(featuredEffect.id, event.currentTarget)}>
            打开互动地球 <ArrowUpRight size={14} aria-hidden="true" />
          </button>}
        </div>
        <p>先看效果，再动手试。选中的组件可带进工作台，比较排版，或自由拼装。</p>
        <button type="button" className="sg-index-jump" onClick={() => searchInput.current?.focus()}>
          <ArrowDown size={15} aria-hidden="true" /> 浏览组件
        </button>
      </div>
      {onUsePageSample ? <div className="sg-sample-grid" role="group" aria-label="整页灵感">
        <PageSample id="settings" onUse={onUsePageSample} onBrowseComponent={browseSampleComponent} searchInput={searchInput} />
        <PageSample id="dashboard" onUse={onUsePageSample} onBrowseComponent={browseSampleComponent} searchInput={searchInput} />
        <PageSample id="editorial" onUse={onUsePageSample} onBrowseComponent={browseSampleComponent} searchInput={searchInput} />
      </div> : featuredEffect && <button type="button" className="sg-feature-plate" onClick={event => open(featuredEffect.id, event.currentTarget)}>
        <span className="sg-feature-art"><img src={featuredEffect.cover} alt="" width={960} height={600} /></span>
        <span className="sg-feature-copy">
          <span className="sg-feature-label">精选效果 / MAGIC UI</span>
          <strong>Globe</strong>
          <span className="sg-feature-link">打开互动地球 <ArrowUpRight size={15} aria-hidden="true" /></span>
        </span>
      </button>}
    </header>
    <div className="sg-browse-controls">
    <div className='sg-collection-nav'><Button variant={coss ? 'ghost' : 'outline'} aria-pressed={!coss} onClick={() => { setCoss(false); setKeyword(''); }}>项目组件</Button><Button variant={coss ? 'outline' : 'ghost'} aria-pressed={coss} onClick={() => { setCoss(true); setKeyword(''); }}>coss ui 组件</Button></div>
    {!coss && selection && <SegmentedControl className="sg-source-control" role="group" aria-label="按使用方式浏览">
      <SegmentedControlItem aria-pressed={source === 'all'} data-pressed={source === 'all' ? '' : undefined} onClick={() => { setSource('all'); setCategory('all'); }}>全部 <span>{total}</span></SegmentedControlItem>
      <SegmentedControlItem aria-pressed={source === 'page'} data-pressed={source === 'page' ? '' : undefined} onClick={() => { setSource('page'); setCategory('all'); }}>可排版组件 <span>{CATALOG.length + 1}</span></SegmentedControlItem>
      <SegmentedControlItem aria-pressed={source === 'magicui'} data-pressed={source === 'magicui' ? '' : undefined} onClick={() => { setSource('magicui'); setLevel('all'); setScene('all'); }}>动效 <span>{magicuiEntries.length}</span></SegmentedControlItem>
    </SegmentedControl>}
    </div>
    {(!coss && source === 'magicui' && level === 'all' && scene === 'all') && <div className="sg-category-shortcuts" role="group" aria-label="快速按效果浏览"><button type="button" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>全部</button>{Object.entries(EFFECT_CATEGORIES).filter(([key]) => magicuiEntries.some(entry => entry.category === key)).map(([key, label]) => <button type="button" key={key} aria-pressed={category === key} onClick={() => setCategory(key as EffectFilter['category'])}>{label}</button>)}</div>}
    <section className="sg-filters" aria-label="图库筛选"><div className="sg-search"><InputGroup><InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon><InputGroupInput ref={searchInput} aria-label="搜索组件" type="search" placeholder="搜索组件…" value={keyword} onChange={e => setKeyword(e.target.value)} /></InputGroup></div>{!coss && <><Button variant="outline" disabled={!keyword && source === 'all' && category === 'all' && level === 'all' && scene === 'all'} onClick={clear}>清除筛选</Button>
      <details className="sg-legacy-filters"><summary>更多筛选{level !== 'all' || scene !== 'all' || category !== 'all' || source === 'personal-ui' ? ' · 已筛选' : ''}</summary><div><label>来源<select aria-label="来源" value={source} onChange={e => setSource(e.target.value)}><option value="all">全部来源</option><option value="page">可排版（全部来源）</option><option value="personal-ui">Personal UI</option><option value="magicui">Magic UI</option></select></label><label>效果分类<select aria-label="效果分类" value={category} onChange={e => setCategory(e.target.value as EffectFilter['category'])}><option value="all">全部效果</option>{Object.entries(EFFECT_CATEGORIES).filter(([key]) => magicuiEntries.some(entry => entry.category === key)).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><label>类别<select aria-label="类别" value={level} onChange={e => setLevel(e.target.value)}><option value="all">全部类别</option><option value="primitive">基础控件</option><option value="section">功能区</option></select></label><label>使用场景<select aria-label="使用场景" value={scene} onChange={e => setScene(e.target.value)}><option value="all">全部场景</option>{Object.entries(SCENES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div></details></>}
    </section>
    {sampleLookup && <aside className="sg-sample-lookup" aria-label="样板组件跳转">
      <p><span>来自样板「{sampleLookup.sampleTitle}」</span><strong>{sampleLookup.componentTitle}</strong></p>
      <Button variant="outline" onClick={restoreSampleFilters}>恢复原筛选</Button>
    </aside>}
    {coss ? <CossCollection query={keyword} selection={selection} /> : <>
    <div className="sg-results-heading"><p role="status">{results.length + effects.length === total ? '全部组件' : '筛选结果'} <span>{results.length + effects.length} 项</span></p></div>
    {results.length + effects.length ? <div className="sg-gallery-grid">{results.map(entry => <GalleryCard key={entry.id} entry={entry} coverBase={coverBase} open={open} selection={selection} />)}{effects.map(entry => <EffectCard key={entry.id} entry={entry} open={open} selection={selection} />)}</div> : <section className="sg-empty"><h2>没有匹配的组件</h2><p>所有筛选条件会同时生效，试试清除类别或场景。</p><Button onClick={clear}>清除全部筛选</Button></section>}
    </>}
    {selection && (!coss || selection.items.length > 0) && <Sheet open={selectionOpen} onOpenChange={setSelectionOpen}><aside className="sg-selection-bar" aria-label="选型清单"><div><strong>{`已选 ${selection.items.length} 项`}</strong><span>{selection.items.length ? '继续逛，或带到工作台组织页面。' : '从可排版组件开始，选择不会打断浏览。'}</span></div><SheetTrigger render={<Button variant="outline" />}>查看已选（{selection.items.length}）</SheetTrigger><Button disabled={!selection.items.length || selection.busy} loading={selection.busy} onClick={selection.onContinue}>下一步：排版</Button></aside>
      <SheetPopup className="sg-coss-sheet" closeProps={{ 'aria-label': '关闭' }}>
        <SheetHeader><SheetTitle>已选组件 · {selection.items.length} 项</SheetTitle><SheetDescription>带到工作台后，可以确认页面归属，再比较排版。</SheetDescription></SheetHeader>
        <SheetPanel>
        {selection.items.length ? <ul className="sg-selected-list">{selection.items.map(item => {
          const entry = PAGE_CATALOG.find(entry => entry.id === item.componentId)!;
          const variant = item.variantId === 'default' ? '默认款' : getDefinition(item.componentId)!.variants.find(variant => variant.id === item.variantId)!.title;
          return <li key={item.id} data-component-id={item.componentId}><div><strong>{entry.title}</strong><span>{variant} · {entry.level === 'primitive' ? '基础控件' : '功能区'}</span></div><button type="button" aria-label={`移除${entry.title} ${variant}`} onClick={event => {
            const row = event.currentTarget.closest('li')!;
            const next = (row.nextElementSibling ?? row.previousElementSibling)?.querySelector('button') as HTMLButtonElement | null;
            (next ?? browseButton.current)?.focus(); selection.onRemove(item.id);
          }}>移除</button></li>;
        })}</ul> : <div className="sg-selection-empty"><h3>还没选组件</h3><p>回到图库，选择任一可排版组件的默认款，或从详情带入配置。</p></div>}
        </SheetPanel><SheetFooter className="sg-selection-actions"><Button ref={browseButton} variant="outline" onClick={() => setSelectionOpen(false)}>继续浏览</Button><Button disabled={!selection.items.length || selection.busy} loading={selection.busy} onClick={selection.onContinue}>进入排版工作台</Button></SheetFooter>
      </SheetPopup></Sheet>}
    {selectedEffect ? <EffectDetail key={selectedEffect.id} entry={selectedEffect} onClose={() => setClosing(true)} onAfterClose={afterClose}
      pageAction={selection && selectedEffect.id === gridPatternBlock.id ? <GridBlockSelection selection={selection} /> : undefined}
    /> : selected && <ComponentDetail key={selected} componentId={selected} onAdd={onAdd} onClose={() => setClosing(true)} onAfterClose={afterClose} />}
  </main>;
}
