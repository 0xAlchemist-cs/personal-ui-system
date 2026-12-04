import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useRef, useState, type RefObject } from 'react';
import { PAGE_CATALOG } from './catalog';
import { Button } from './coss/button';
import { Sheet, SheetDescription, SheetFooter, SheetHeader, SheetPanel, SheetPopup, SheetTitle, SheetTrigger } from './coss/sheet';
import './page-sample.css';

export type PageSampleId = 'settings' | 'dashboard' | 'editorial';

const PAGE_SAMPLES = {
  settings: {
    number: '01', title: '工作区设置',
    description: '把工作区信息、通知和偏好放进同一页。',
    components: ['magicui/grid-pattern', 'coss/avatar', 'coss/badge', 'TextInput', 'coss/separator', 'coss/switch', 'coss/checkbox'],
  },
  dashboard: {
    number: '02', title: '成员管理',
    description: '从成员概览进入工作列表，按姓名或状态筛选示例数据。',
    components: ['StatsOverview', 'DataTable'],
  },
  editorial: {
    number: '03', title: '内容首页',
    description: '用清晰的导读和文章列表搭建团队内容入口。',
    components: ['magicui/grid-pattern', 'ArticleList', 'AuthorProfile'],
  },
} satisfies Record<PageSampleId, { number: string; title: string; description: string; components: string[] }>;

export function PageSample({ id, onUse, onBrowseComponent, searchInput }: {
  id: PageSampleId;
  onUse: (id: PageSampleId) => Promise<void>;
  onBrowseComponent: (id: string, sampleTitle: string, componentTitle: string) => void;
  searchInput: RefObject<HTMLInputElement | null>;
}) {
  const { number, title, description, components } = PAGE_SAMPLES[id];
  const cover = `${import.meta.env.BASE_URL}studio-samples/${id}.png`;
  const [open, setOpen] = useState(false);
  const browsing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const openCopy = async () => {
    setBusy(true);
    setError('');
    try { await onUse(id); } catch (failure) {
      setError(failure instanceof Error ? failure.message : '暂时打不开样板，请重试。');
    } finally { setBusy(false); }
  };
  return <Sheet open={open} onOpenChange={next => {
    if (next) browsing.current = false;
    setOpen(next);
  }}>
    <SheetTrigger className="sg-sample-card" aria-label={`查看${title}样板`}>
      <span className="sg-sample-image"><img src={cover} alt="" /></span>
      <span className="sg-sample-caption">
        <span><span className="sg-sample-kicker">整页灵感 / {number}</span><strong>{title}</strong></span>
        <span className="sg-sample-action">查看样板 <ArrowUpRight size={15} aria-hidden="true" /></span>
      </span>
    </SheetTrigger>
    <SheetPopup className="sg-coss-sheet sg-sample-sheet" closeProps={{ 'aria-label': '关闭样板' }}
      finalFocus={() => browsing.current ? searchInput.current : true}>
      <SheetHeader>
        <p className="sg-sample-kicker">整页灵感 / {number}</p>
        <SheetTitle>{title}</SheetTitle>
        <SheetDescription>{description}</SheetDescription>
      </SheetHeader>
      <SheetPanel>
        <h3>使用的组件</h3>
        <ul aria-label="使用的组件" className="sg-sample-components">{components.map(componentId => {
          const componentTitle = PAGE_CATALOG.find(entry => entry.id === componentId)!.title.replace(/^coss /, '');
          return <li key={componentId}>
            <button type="button" aria-label={`在图库查看${componentTitle}`} onClick={() => {
              browsing.current = true;
              onBrowseComponent(componentId, title, componentTitle);
              setOpen(false);
            }}>{componentTitle} <ArrowRight size={13} aria-hidden="true" /></button>
          </li>;
        })}</ul>
        <figure className="sg-sample-preview">
          <figcaption>
            <span>页面实拍</span>
            <a className="sg-sample-original" href={cover} target="_blank" rel="noopener">
              查看原图（新标签页） <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </figcaption>
          <img src={cover} alt={`${title}样板的页面实拍`} />
        </figure>
      </SheetPanel>
      <SheetFooter>
        <span className="sg-sample-note">创建独立副本，可随意修改。</span>
        <Button onClick={() => void openCopy()} loading={busy} disabled={busy}>用这套开始 <ArrowUpRight size={15} aria-hidden="true" /></Button>
        {error && <p className="sg-sample-error" role="alert">{error}</p>}
      </SheetFooter>
    </SheetPopup>
  </Sheet>;
}
