import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '../gallery/coss/button';
import type { CartItem, Device, LayoutMode, PresetId, StudioProject } from '../document/types';
import type { EditHistory } from '../document/commands';
import { createHistory, executeBatch, redo, undo } from '../document/commands';
import { parseProject } from '../document/project';
import { resolveStyle } from '../document/styles';
import { COMPONENTS, getDefinition } from '../gallery/registry';
import { gridPatternBlock, PRESETS, PRESET_LABELS } from '../gallery/catalog';
import { DEVICE_LABELS } from '../document/doc-tree-style';
import { maskedBaseFields, nodeInSubtree, nodeTitle, parentOf, resolveShortcut } from './adapter';
import { PreviewSurface } from './PreviewSurface';
import { PageTree } from './PageTree';
import { PropertiesPanel } from './PropertiesPanel';
import './editor.css';

/**
 * Three-column M05 workspace. Every design change is one EditCommand batch through the M01
 * history; the presented doc is written back into the whole project so candidates stay frozen
 * and a JSON round-trip restores positions, props, device overrides and layering. Device,
 * zoom, selection and preview switches never touch history.
 */
export function StudioEditor({ project, onChange }: { project: StudioProject; onChange: (next: StudioProject) => void }) {
  if (!project.workingDoc) return <section className="se-root" aria-label="编辑器">
    <p className="se-feedback">当前项目还没有工作稿；请先在方案比较里交接候选或创建自由拼装稿。</p>
  </section>;
  return <EditorInner project={project} onChange={onChange} />;
}

function EditorInner({ project, onChange }: { project: StudioProject; onChange: (next: StudioProject) => void }) {
  const [history, setHistory] = useState<EditHistory>(() => createHistory(project.workingDoc!));
  const [pageId, setPageId] = useState(project.workingDoc!.pages[0]?.id ?? '');
  const [previewPageId, setPreviewPageId] = useState('');
  const [device, setDevice] = useState<Device>(() => matchMedia('(max-width: 480px)').matches ? 'mobile' : 'desktop');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [zoom, setZoom] = useState(() => device === 'mobile' ? 0.75 : 0.5);
  const [showStructure, setShowStructure] = useState(() => matchMedia('(min-width: 1024px)').matches);
  const [showProperties, setShowProperties] = useState<boolean | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const panelsId = useId();
  const [previewSession, setPreviewSession] = useState(0);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const canvasRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const historyRef = useRef(history);
  const projectRef = useRef(project);
  const syncedProjectRef = useRef(project);

  const doc = history.present;
  const page = doc.pages.find(item => item.id === pageId) ?? doc.pages[0];
  const shownPage = mode === 'preview' ? doc.pages.find(item => item.id === previewPageId) ?? page : page;
  // Derived, never state-synced: a selection pointing at a removed node simply reads as empty.
  const activeSelectedId = selectedId && doc.nodes[selectedId] ? selectedId : null;

  const propertiesOpen = showProperties ?? (activeSelectedId !== null);

  // Ref mirrors are synced in effects (never during render); commit() keeps them ahead of
  // React while a gesture hands the next history straight to the next event.
  useEffect(() => { historyRef.current = history; }, [history]);
  useEffect(() => { projectRef.current = project; }, [project]);

  // External replacement (JSON reload or a fresh handoff): rebuild this editor from the new
  // working doc. Our own commits are pre-marked in syncedProjectRef and never trigger this.
  useEffect(() => {
    if (syncedProjectRef.current === project) return;
    syncedProjectRef.current = project;
    if (project.workingDoc && project.workingDoc !== historyRef.current.present) {
      historyRef.current = createHistory(project.workingDoc);
      setHistory(historyRef.current);
      setSelectedId(null);
      setPageId(project.workingDoc.pages[0]?.id ?? '');
    }
  }, [project]);

  const commit = (next: EditHistory, noteText?: string) => {
    if (next === historyRef.current) return;
    historyRef.current = next;
    setHistory(next);
    const nextProject = { ...projectRef.current, workingDoc: next.present };
    syncedProjectRef.current = nextProject;
    projectRef.current = nextProject;
    onChange(nextProject);
    if (noteText) setNote(noteText);
    setError('');
  };
  const runCommands = (commands: Parameters<typeof executeBatch>[1], noteText?: string) => {
    try {
      const next = executeBatch(historyRef.current, commands);
      // A legacy desktop override wins over base in resolveStyle: desktop gestures that wrote
      // base fields can look "unmoved" while tablet/mobile did change. Name it, never hide it.
      let note = noteText;
      if (device === 'desktop') {
        const masked = new Set<string>();
        for (const command of commands) {
          if (command.type !== 'set-style' || command.device !== 'base') continue;
          const override = next.present.nodes[command.nodeId]?.overrides.desktop;
          if (maskedBaseFields(override, command.patch).length) masked.add(command.nodeId);
        }
        if (masked.size) note = `${noteText ?? ''}注意：${[...masked].join('、')} 存在桌面覆盖，遮住了刚写入基础样式的字段；请到属性面板切换「编辑桌面覆盖」或重置桌面覆盖。`.trim();
      }
      commit(next, note);
      return next.present;
    }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)); }
  };
  const undoDesign = () => commit(undo(historyRef.current), '已撤销上一步。');
  const redoDesign = () => commit(redo(historyRef.current), '已重做上一步。');

  const selectNode = (nodeId: string | null) => {
    setSelectedId(nodeId);
    if (nodeId && page) {
      const owner = doc.pages.find(item => item.id !== page.id && nodeInSubtree(doc, item.rootNodeId, nodeId));
      if (owner) setPageId(owner.id);
    }
  };

  const enterPreview = () => {
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setShowOptions(false);
    setPreviewSession(session => session + 1); // runtime remounts, transient inputs never survive
    setPreviewPageId(page?.id ?? '');
    setMode('preview');
  };
  const exitPreview = useCallback(() => {
    setMode('edit');
    requestAnimationFrame(() => {
      const selected = activeSelectedId ? canvasRef.current?.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(activeSelectedId)}"]`) : null;
      (selected ?? restoreFocusRef.current ?? canvasRef.current)?.focus();
    });
  }, [activeSelectedId]);

  // Portals can escape the canvas. Let an open preview overlay handle its own Escape first.
  useEffect(() => {
    if (mode !== 'preview') return;
    const onKey = (event: KeyboardEvent) => {
      if (resolveShortcut(event, { mode: 'preview', canvasFocus: false }) === 'exit-preview') {
        event.stopPropagation(); exitPreview();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [mode, exitPreview]);

  const handleKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const canvasFocus = Boolean(canvasRef.current?.contains(event.target as Node));
    const shortcut = resolveShortcut(event.nativeEvent, { mode, canvasFocus });
    if (!shortcut) return;
    event.preventDefault();
    if (shortcut === 'exit-preview') { exitPreview(); return; }
    if (mode === 'preview') return;
    if (shortcut === 'deselect') { setSelectedId(null); return; }
    if (shortcut === 'undo') { undoDesign(); return; }
    if (shortcut === 'redo') { redoDesign(); return; }
    if (!activeSelectedId) return;
    const isRoot = doc.pages.some(item => item.rootNodeId === activeSelectedId);
    if (shortcut === 'delete') {
      if (!isRoot) runCommands([{ type: 'remove', nodeId: activeSelectedId }], '已删除选中节点（含子树）。');
      return;
    }
    const parent = parentOf(doc, activeSelectedId);
    if (!parent) return;
    const index = parent.children.indexOf(activeSelectedId);
    if (shortcut === 'raise' && index < parent.children.length - 1) runCommands([{ type: 'move', nodeId: activeSelectedId, parentId: parent.id, index: index + 1 }]);
    if (shortcut === 'lower' && index > 0) runCommands([{ type: 'move', nodeId: activeSelectedId, parentId: parent.id, index: index - 1 }]);
  };

  const insertTarget = useMemo(() => {
    if (!page) return null;
    const selected = activeSelectedId ? doc.nodes[activeSelectedId] : undefined;
    if (selected?.componentId.startsWith('layout.') && nodeInSubtree(doc, page.rootNodeId, selected.id)) return { pageId: page.id, parentId: selected.id };
    const parent = selected ? parentOf(doc, selected.id) : null;
    if (parent && nodeInSubtree(doc, page.rootNodeId, parent.id)) return { pageId: page.id, parentId: parent.id };
    return { pageId: page.id, parentId: page.rootNodeId };
  }, [doc, page, activeSelectedId]);

  const insertItem = (item: CartItem, target = insertTarget, message = `已插入 ${item.componentId}。`, at?: number) => {
    if (!target) return;
    const parent = doc.nodes[target.parentId]!;
    const index = at ?? parent.children.length;
    return runCommands([{ type: 'insert', ...target, index, item }], message)?.nodes[parent.id]?.children[index];
  };
  const insertGridBlock = (before?: { parentId: string; index: number; title: string }) => {
    if (!page) return;
    const id = insertItem({ id: crypto.randomUUID(), componentId: gridPatternBlock.id, variantId: 'default', props: gridPatternBlock.defaults },
      { pageId: page.id, parentId: before?.parentId ?? page.rootNodeId },
      before ? `已在「${before.title}」前添加浅网格标题区。` : `已在「${page.title || '未命名页面'}」页尾添加浅网格标题区。`, before?.index);
    if (id) {
      setSelectedId(id);
      if (before) canvasRef.current?.focus({ preventScroll: true });
    }
  };
  const selectedContent = activeSelectedId ? doc.nodes[activeSelectedId] : undefined;
  const contentParent = selectedContent && parentOf(doc, selectedContent.id);
  const roles = selectedContent && getDefinition(selectedContent.componentId)?.roles;
  // Only a real in-flow content sibling in a column has an unambiguous "before".
  const gridBefore = page && selectedContent && contentParent?.componentId === 'layout.column'
    && roles?.includes('main') && !roles.includes('header') && !roles.includes('navigation')
    && nodeInSubtree(doc, page.rootNodeId, selectedContent.id)
    && (['desktop', 'tablet', 'mobile'] as const).every(size => resolveStyle(selectedContent, size).position !== 'free')
    ? { parentId: contentParent.id, index: contentParent.children.indexOf(selectedContent.id), title: nodeTitle(doc, selectedContent.id) } : null;
  const insertContainer = (layoutMode: LayoutMode) => {
    if (!insertTarget) return;
    const parent = doc.nodes[insertTarget.parentId]!;
    runCommands([{
      type: 'insert-container', pageId: insertTarget.pageId, parentId: insertTarget.parentId, index: parent.children.length, mode: layoutMode,
      style: layoutMode === 'free' ? { widthMode: 'fixed', width: 720, heightMode: 'fixed', height: 480 } : undefined,
    }], `已插入${layoutMode === 'free' ? '自由' : layoutMode}容器。`);
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(projectRef.current, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${projectRef.current.title || 'project'}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setNote('已下载项目 JSON。用「从 JSON 恢复」可验证位置、参数、设备覆盖与层级完整返回。');
  };
  const reloadJson = async (file: File) => {
    try {
      const parsed = parseProject(JSON.parse(await file.text()), COMPONENTS);
      if (!parsed.workingDoc) throw new Error('该 JSON 没有工作稿；请选择包含 workingDoc 的项目导出。');
      setError('');
      setNote('已从 JSON 恢复项目；数据经 parseProject 校验后原样返回编辑器。');
      onChange(parsed); // external replacement → history rebuilt once, no fake storage layer
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  };

  const sourceLabel = project.sourceVariantId ? '候选交接稿' : '自由拼装稿';
  return <div className="se-root" data-mode={mode} data-testid="studio-editor" onKeyDown={handleKey}>
    <header className="se-toolbar">
      <h2>画布与页面 <span className="se-tree-kind">{sourceLabel}</span></h2>
      <Button className="se-toolbar-more" variant="outline" size="sm" aria-expanded={showOptions}
        aria-controls={`${mode === 'edit' ? `${panelsId}-grid ` : ''}${panelsId}-zoom ${panelsId}-preset ${panelsId}-json-download ${panelsId}-json-restore`}
        onClick={() => setShowOptions(!showOptions)}>更多 <ChevronDown aria-hidden="true" /></Button>
      <label className="se-toolbar-page">页面
        <select value={shownPage?.id ?? ''} onChange={event => {
          if (mode === 'preview') setPreviewPageId(event.target.value);
          else { setPageId(event.target.value); setSelectedId(null); }
        }} disabled={!doc.pages.length}>
          {doc.pages.map(item => <option key={item.id} value={item.id}>{item.title || '未命名页面'}</option>)}
        </select>
      </label>
      {mode === 'edit' && <Button id={`${panelsId}-grid`} className="se-toolbar-option" variant="outline"
        onClick={() => insertGridBlock()} disabled={!page}>在页尾添加浅网格标题区</Button>}
      <fieldset><legend>设备</legend>
        {(['desktop', 'tablet', 'mobile'] as Device[]).map(item => <label key={item} className="se-radio-row">
          <input type="radio" name="se-device" value={item} checked={device === item} onChange={() => setDevice(item)} />{DEVICE_LABELS[item]}
        </label>)}
      </fieldset>
      <label id={`${panelsId}-zoom`} className="se-toolbar-option">缩放
        <select value={zoom} onChange={event => setZoom(Number(event.target.value))}>
          <option value={1}>100%</option><option value={0.75}>75%</option><option value={0.5}>50%</option>
        </select>
      </label>
      <label id={`${panelsId}-preset`} className="se-toolbar-option">工作稿风格
        <select value={doc.presetId} onChange={event => runCommands([{ type: 'set-preset', presetId: event.target.value as PresetId }])}>
          {PRESETS.map(preset => <option key={preset} value={preset}>{PRESET_LABELS[preset]}</option>)}
        </select>
      </label>
      <div className="se-actions">
        <Button variant="outline" onClick={undoDesign} disabled={!history.past.length} data-testid="se-undo">撤销</Button>
        <Button variant="outline" onClick={redoDesign} disabled={!history.future.length} data-testid="se-redo">重做</Button>
        {mode === 'edit'
          ? <Button className="se-run-preview" variant="outline" onClick={enterPreview} data-testid="se-preview">运行预览</Button>
          : <Button variant="outline" onClick={exitPreview} data-testid="se-exit-preview">退出预览（Esc）</Button>}
        <Button id={`${panelsId}-json-download`} className="se-toolbar-option" variant="outline"
          onClick={downloadJson} data-testid="se-download-json">下载项目 JSON</Button>
        <Button id={`${panelsId}-json-restore`} className="se-toolbar-option" variant="outline"
          onClick={() => fileRef.current?.click()} data-testid="se-reload-json">从 JSON 恢复</Button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={event => {
          const file = event.target.files?.[0];
          if (file) void reloadJson(file);
          event.target.value = '';
        }} />
      </div>
    </header>
    {(error || note) && <p className="se-feedback" role={error ? 'alert' : 'status'} data-error={error || undefined}>{error || note}</p>}
    {mode === 'edit' && <div className="se-panelbar">
      <div className="se-panelbar-context">
        <strong>{page?.title || '未命名页面'}</strong>
        <span>{activeSelectedId ? `已选：${nodeTitle(doc, activeSelectedId)}` : '点击画布里的组件，或从页面结构选择。'}</span>
      </div>
      <div className="se-panelbar-actions">
        <Button variant="outline" aria-controls={`${panelsId}-structure`} aria-expanded={showStructure}
          onClick={() => setShowStructure(!showStructure)}>页面结构</Button>
        <Button variant="outline" aria-controls={`${panelsId}-properties`} aria-expanded={propertiesOpen}
          onClick={() => setShowProperties(!propertiesOpen)}>属性</Button>
      </div>
    </div>}
    <div className="se-workspace">
    <PreviewSurface doc={doc} pageId={shownPage?.id ?? ''} device={device} zoom={zoom} mode={mode} selectedId={activeSelectedId}
      previewSession={previewSession} canvasRef={canvasRef} onSelect={selectNode} onGesture={runCommands}
      onNavigate={mode === 'preview' ? id => {
        setPreviewPageId(id);
        canvasRef.current?.scrollTo(0, 0);
        canvasRef.current?.focus({ preventScroll: true });
      } : undefined} />
      {mode === 'edit' && <>
        <div className="se-workspace-structure" id={`${panelsId}-structure`} hidden={!showStructure}>
          <PageTree doc={doc} cart={project.cart} pageId={page?.id ?? ''} selectedId={activeSelectedId} insertTarget={insertTarget}
            onSelect={selectNode} onSelectPage={setPageId} onGesture={runCommands} onInsert={insertItem} onInsertContainer={insertContainer} />
        </div>
        <div className="se-workspace-properties" id={`${panelsId}-properties`} hidden={!propertiesOpen}>
          <PropertiesPanel key={activeSelectedId ?? 'none'} doc={doc} device={device} selectedId={activeSelectedId} pageRootId={page?.rootNodeId ?? ''} onGesture={runCommands}
            onInsertGridBefore={gridBefore ? () => insertGridBlock(gridBefore) : undefined} />
        </div>
      </>}
    </div>
    {mode === 'edit' && <p className="se-narrow-note">手机上可以浏览、选择和调整属性；拖拽与精细排版更适合宽屏。</p>}
    <details className="se-hintbar"><summary>{mode === 'edit' ? '画布快捷键' : '预览提示'}</summary>
      {mode === 'edit'
        ? <p>画布聚焦时：Delete 删除 · Ctrl+Z 撤销 · Ctrl+Shift+Z / Ctrl+Y 重做 · Alt+↑/↓ 调层级 · Esc 取消选中。</p>
        : <p>按 Esc 返回编辑。这里的输入和切换只在当前预览生效，不写入工作稿。</p>}
    </details>
  </div>;
}
