import { Button, Modal } from 'antd';
import { useState } from 'react';
import type { PageKind, StudioProject } from '../document/types';
import { getDefinition } from '../gallery/registry';
import { containDialogTab } from '../../../components/dialog-focus';
import { suggestPages, unassignedReason } from './suggest-pages';
import { assignItem, changePlan, confirmationIssues, deletePage, isShared, navigationConflicts } from './transitions';
import type { NavigationAlternatives } from './transitions';

export function PageGrouping({ project, onChange, alternatives, onAlternatives, onConfirm }: {
  project: StudioProject; onChange: (value: StudioProject) => void; alternatives: NavigationAlternatives;
  onAlternatives: (value: NavigationAlternatives) => void; onConfirm: () => void;
}) {
  const [deleting, setDeleting] = useState<string | null>(null);
  const [destination, setDestination] = useState('');
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newKind, setNewKind] = useState<PageKind>('detail');
  const plan = project.pagePlan;
  const conflicts = navigationConflicts(project, alternatives);
  const assigned = new Set(Object.values(plan.assignments).flat());
  const issues = confirmationIssues(project, alternatives);
  const deletingPage = plan.pages.find(page => page.id === deleting);
  const applySuggestion = () => onChange(changePlan(project, suggestPages(project.cart)));
  return <section className="sc-grouping" aria-labelledby="grouping-title"><div className="sc-section-heading"><div><span className="sc-eyebrow">02 / 页面归属</span><h2 id="grouping-title">让每个组件有去处。</h2></div><Button disabled={!project.cart.length} onClick={() => { if (plan.pages.length) setSuggestOpen(true); else applySuggestion(); }}>建议分组</Button></div>
    <p className="sc-muted">按用途与场景的确定性规则建议；公共页头、导航与页脚可跨页复用。主内容只选一页。</p>
    <form className="sc-new-page" onSubmit={e => { e.preventDefault(); if (!newTitle.trim()) return; const id = crypto.randomUUID(); onChange(changePlan(project, { ...plan, pages: [...plan.pages, { id, title: newTitle.trim(), kind: newKind }] })); setNewTitle(''); }}><label>新页面名称<input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="例如：帮助中心" /></label><label>页面用途<select value={newKind} onChange={e => setNewKind(e.target.value as PageKind)}>{Object.entries({ marketing: '营销', article: '文章', listing: '列表', detail: '详情', account: '账户', dashboard: '概览' }).map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label><Button htmlType="submit" disabled={!newTitle.trim()}>新建页面</Button></form>
    <div className="sc-page-list">{plan.pages.map(page => <div className="sc-page-heading" key={page.id}><label>页面名称<input aria-label={`重命名${page.title}`} value={page.title} onChange={e => onChange(changePlan(project, { ...plan, pages: plan.pages.map(value => value.id === page.id ? { ...value, title: e.target.value } : value) }))} /></label><span>{(plan.assignments[page.id] ?? []).length} 个实例</span><Button danger aria-label={`删除${page.title}`} onClick={() => { if (!(plan.assignments[page.id] ?? []).length) onChange(deletePage(project, page.id, null)); else { setDeleting(page.id); setDestination(''); } }}>删除页面</Button></div>)}</div>
    {project.cart.length > 0 && <div className="sc-matrix-scroll" tabIndex={0} aria-label="页面分组矩阵，可横向滚动"><table className="sc-matrix"><caption>逐项选择页面 · {project.cart.filter(item => !assigned.has(item.id)).length} 项待分配</caption><thead><tr><th scope="col">组件 / 归属方式</th>{plan.pages.map(page => <th scope="col" key={page.id}>{page.title || '未命名页面'}</th>)}<th scope="col">状态</th></tr></thead><tbody>{project.cart.map(item => <tr key={item.id}><th scope="row"><strong>{getDefinition(item.componentId)!.title}</strong><small>{item.componentId} · {isShared(item) ? '可跨页' : '单页'}</small></th>{plan.pages.map(page => <td key={page.id}><input type="checkbox" aria-label={`${item.componentId} ${item.id} 分配到${page.title}`} checked={(plan.assignments[page.id] ?? []).includes(item.id)} onChange={e => onChange(assignItem(project, item.id, page.id, e.target.checked))} />{(alternatives[page.id] ?? []).includes(item.id) && <small>备选导航</small>}</td>)}<td>{assigned.has(item.id) ? <span className="sc-assigned">已分配</span> : <span className="sc-unassigned">待分配<small>{unassignedReason(item)}</small></span>}</td></tr>)}</tbody></table></div>}
    {conflicts.map(({ page, items }) => <section className="sc-conflict" role="alert" key={page.id}><h3>{page.title}：主导航冲突</h3><p>同页有多个主导航。保留一种会将其余导航移至待分配；也可在矩阵移页，或明确设为本次备选。</p>{items.map(item => <div className="sc-conflict-actions" key={item.id}><strong>{getDefinition(item.componentId)!.title}</strong><Button onClick={() => { let next = project; for (const other of items) if (other.id !== item.id) next = assignItem(next, other.id, page.id, false); onChange(next); }}>保留此导航</Button><Button onClick={() => onAlternatives({ ...alternatives, [page.id]: [...(alternatives[page.id] ?? []), item.id] })}>设为备选</Button></div>)}</section>)}
    {Object.entries(alternatives).map(([pageId, ids]) => ids.length > 0 && <p className="sc-alternative" key={pageId}>本次备选 · {plan.pages.find(page => page.id === pageId)?.title}：{ids.map(id => getDefinition(project.cart.find(item => item.id === id)!.componentId)!.title).join('、')}<Button onClick={() => onAlternatives({ ...alternatives, [pageId]: [] })}>恢复为主导航</Button></p>)}
    <footer className="sc-confirm"><div role="status">{project.planConfirmed ? <strong>分组已确认</strong> : issues.length ? <ul>{issues.map(issue => <li key={issue}>{issue}</li>)}</ul> : <strong>归属完整，可以确认。</strong>}</div><Button type="primary" disabled={issues.length > 0} onClick={onConfirm}>确认分组并生成</Button><p className="sc-muted">当前确认会发出真实事件；方案生成由 M04 接入。备选导航仅用于本次会话，分组变化后需要重新选择。</p></footer>
    <Modal title={`删除${deletingPage?.title ?? '页面'}并移动组件`} open={deleting !== null} onCancel={() => setDeleting(null)} onOk={() => { onChange(deletePage(project, deleting!, destination)); setDeleting(null); }} okText="移动并删除页面" cancelText="取消" okButtonProps={{ disabled: !destination }} getContainer={false} focusable={{ trap: true }} mask={{ closable: false }} modalRender={content => <div onKeyDownCapture={containDialogTab}>{content}</div>}><label className="sc-modal-field">移入页面<select aria-label="移入页面" value={destination} onChange={e => setDestination(e.target.value)}><option value="">请选择目标页面</option>{plan.pages.filter(page => page.id !== deleting).map(page => <option key={page.id} value={page.id}>{page.title}</option>)}</select></label>{plan.pages.length === 1 && <p>先取消并新建一个页面，再移动这些组件。</p>}</Modal>
    <Modal title="替换当前页面分组？" open={suggestOpen} onCancel={() => setSuggestOpen(false)} onOk={() => { applySuggestion(); setSuggestOpen(false); }} okText="应用建议" cancelText="取消" getContainer={false} focusable={{ trap: true }} modalRender={content => <div onKeyDownCapture={containDialogTab}>{content}</div>}><p>重新按规则建议页面归属，将替换当前页面名称与勾选；购物车、候选和工作稿保留。</p></Modal>
  </section>;
}
