import { ArrowUpRight, PanelsTopLeft } from 'lucide-react';
import { Input, Modal } from 'antd';
import { Button } from '../gallery/coss/button';
import { Input as CossInput } from '../gallery/coss/input';
import { useEffect, useState } from 'react';
import { COMPONENTS } from '../gallery/registry';
import { confirmProjectImport, deleteProject, duplicateProject, listProjects, newProject, openProject, prepareProjectImport, renameProject } from './projects';
import type { PreparedImport, ProjectSession } from './projects';
import { loadPreferences, resolveFavorites, setFavorite } from './preferences';
import type { Preferences } from './preferences';
import './storage.css';

export type ProjectLibraryProps = { onOpen: (session: ProjectSession) => void; loadExample?: () => Promise<string> };

export function ProjectLibrary({ onOpen, loadExample }: ProjectLibraryProps) {
  const [projects, setProjects] = useState<{ id: string; title: string }[]>([]);
  const [preferences, setPreferences] = useState<Preferences>({ favorites: [], lastOpenProject: null });
  const [title, setTitle] = useState('');
  const [rename, setRename] = useState<{ id: string; title: string } | null>(null);
  const [remove, setRemove] = useState<{ id: string; title: string } | null>(null);
  const [prepared, setPrepared] = useState<PreparedImport | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [openingExample, setOpeningExample] = useState(false);
  const [loading, setLoading] = useState(true);
  const refresh = async () => { const [items, prefs] = await Promise.all([listProjects(), loadPreferences()]); setProjects(items); setPreferences(prefs); };
  useEffect(() => {
    void Promise.all([listProjects(), loadPreferences()]).then(([items, prefs]) => { setProjects(items); setPreferences(prefs); })
      .catch(failure => setError(String(failure))).finally(() => setLoading(false));
  }, []);
  const run = async (action: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await action(); await refresh(); } catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)); }
    finally { setBusy(false); }
  };
  const open = async (id: string) => {
    const session = await openProject(id); if (!session) throw new Error('项目不存在，请刷新项目库。'); onOpen(session);
  };
  const openExample = () => {
    if (!loadExample) return;
    setOpeningExample(true);
    void run(async () => {
      const preparedExample = prepareProjectImport(await loadExample());
      const session = await confirmProjectImport(preparedExample);
      await open(session.project.id);
    }).finally(() => setOpeningExample(false));
  };
  return <main className="sl-library"><header><span className="sl-eyebrow">UI STUDIO · 本机设计</span><h1>项目库</h1>
    <p>{loadExample ? '项目保存在此浏览器。清除站点数据前，请下载项目 JSON 备份。' : '设计保存在此浏览器。清除浏览器数据会移除项目；下载项目 JSON 可独立备份。GitHub 只保存程序与内置资产。'}</p></header>
    <form className="sl-create" onSubmit={event => { event.preventDefault(); if (title.trim()) void run(async () => { const created = await newProject(title.trim()); setTitle(''); await open(created.id); }); }}>
      <label htmlFor="new-project-title">项目名称</label><div className="sl-inline"><CossInput id="new-project-title" value={title} onChange={event => setTitle(event.target.value)} placeholder="给新设计起个名字" /><Button type="submit" disabled={!title.trim() || busy}>新建项目</Button></div>
    </form>
    {error && <div role="alert" className="sl-error">{error} <Button onClick={() => void run(refresh)}>重试读取</Button></div>}
    <section aria-label="本机项目"><h2>本机项目 <span>({projects.length})</span></h2>{loading ? <p role="status">正在读取项目…</p> : !projects.length ? <p>还没有本机项目。新建一个设计，或导入已有 JSON。</p> : <ul className="sl-projects">{projects.map(item => <li key={item.id}><div><h3>{item.title}</h3>{preferences.lastOpenProject === item.id && <span>上次打开</span>}</div><div className="sl-inline">
      <Button disabled={busy} onClick={() => void run(() => open(item.id))}>打开</Button><Button variant="ghost" disabled={busy} onClick={() => setRename(item)}>改名</Button><Button variant="ghost" disabled={busy} onClick={() => void run(async () => { await duplicateProject(item.id); })}>复制</Button><Button variant="destructive-outline" disabled={busy} onClick={() => setRemove(item)}>删除</Button>
    </div></li>)}</ul>}</section>
    <section className="sl-start" aria-label={loadExample ? '导入与示例' : '导入项目'}>
      <label className="sl-file">导入项目 JSON<input type="file" accept=".json,application/json" disabled={busy} onChange={async event => {
        const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
        setError(''); try { setPrepared(prepareProjectImport(await file.text())); } catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)); }
      }} /></label>
      {loadExample && <div className="sl-example">
        <div className="sl-example-copy"><span className="sl-example-mark"><PanelsTopLeft size={22} aria-hidden="true" /></span><div><span className="sl-eyebrow">可编辑示例</span><h2>灯塔团队知识库</h2><p>用团队首页和协作手册上手。每次打开都会创建一个可编辑副本。</p></div></div>
        <Button variant="outline" onClick={openExample} disabled={busy && !openingExample} loading={openingExample}>打开灯塔示例 <ArrowUpRight size={15} aria-hidden="true" /></Button>
      </div>}
    </section>
    <section aria-label="独立收藏"><h2>组件收藏</h2><p>收藏与购物车独立，移除收藏不会移除设计中的组件。</p>{!preferences.favorites.length ? <p>尚未收藏组件。</p> : <ul className="sl-favorites">{resolveFavorites(preferences.favorites, COMPONENTS).map(item => <li key={`${item.componentId}/${item.variantId}`}><span>{COMPONENTS.find(def => def.id === item.componentId)?.title ?? item.componentId} · {item.variantId}{!item.available && ' · 已失效'}</span><Button disabled={busy} onClick={() => void run(() => setFavorite(item, false))}>移除收藏</Button></li>)}</ul>}</section>
    <Modal open={rename !== null} title="修改项目名称" onCancel={() => setRename(null)} confirmLoading={busy} onOk={() => { if (rename?.title.trim()) void run(async () => { await renameProject(rename.id, rename.title.trim()); setRename(null); }); }} okText="保存名称" okButtonProps={{ disabled: !rename?.title.trim() }} cancelText="取消"><label>项目名称<Input aria-label="新的项目名称" value={rename?.title ?? ''} onChange={event => setRename(rename ? { ...rename, title: event.target.value } : null)} /></label>{error && <p role="alert" className="sl-error">{error}</p>}</Modal>
    <Modal open={remove !== null} title="删除本机项目？" onCancel={() => setRemove(null)} onOk={() => { if (remove) void run(async () => { await deleteProject(remove.id); setRemove(null); }); }} confirmLoading={busy} okText="确认删除" okButtonProps={{ danger: true }} cancelText="保留项目"><p>将删除“{remove?.title}”。此操作无法撤销，请先保留 JSON 备份。</p>{error && <p role="alert" className="sl-error">{error}</p>}</Modal>
    <Modal open={prepared !== null} title="确认导入为新项目" onCancel={() => setPrepared(null)} onOk={() => { if (prepared) void run(async () => { const session = await confirmProjectImport(prepared); setPrepared(null); await open(session.project.id); }); }} confirmLoading={busy} okText="确认新 ID 导入" cancelText="取消"><dl className="sl-summary"><dt>名称</dt><dd>{prepared?.summary.title}</dd><dt>页面</dt><dd>{prepared?.summary.pageCount}</dd><dt>购物车组件</dt><dd>{prepared?.summary.cartCount}</dd><dt>来源版本</dt><dd>{prepared?.summary.sourceVersion}</dd></dl><p>确认后创建新的项目 ID，不覆盖原项目。文件不含备选导航确认记录，必要时需重新确认分组。</p>{error && <p role="alert" className="sl-error">{error}</p>}</Modal>
  </main>;
}
