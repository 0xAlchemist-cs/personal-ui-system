import { useState } from 'react';
import { Button } from 'antd';
import type { Device, DesignDoc, EditCommand, Json, LayoutMode, Paint, StylePatch } from '../document/types';
import { resolveStyle } from '../document/styles';
import { PAGE_CATALOG } from '../gallery/catalog';
import type { Field } from '../gallery/catalog';
import { getDefinition } from '../gallery/registry';
import { containerTitle, nodeInSubtree, parentOf } from './adapter';
import { scopeForDevice } from './adapter';
import semantic from '../../../../../../design-system/tokens/semantic.json';
import './editor.css';

/**
 * Right column. Component fields come from the single catalog (no second field table); the
 * form boundary validates merged props once via registry.validateProps before a typed
 * set-props. Style fields write the active scope: desktop edits base, tablet/mobile write
 * their override, and a legacy desktop override stays visible, editable and resettable —
 * never silently cleared.
 */

const COLOR_TOKENS = Object.keys(semantic.tokens).filter(key => key.startsWith('color.'));
const DEVICE_LABELS: Record<Device, string> = { desktop: '桌面', tablet: '平板', mobile: '手机' };
const FONT_LABELS: Record<NonNullable<StylePatch['fontFamily']>, string> = { ui: '界面字体', heading: '标题字体', mono: '等宽字体' };
const WEIGHTS: NonNullable<StylePatch['fontWeight']>[] = [400, 500, 600, 700];
const LAYOUT_MODES: LayoutMode[] = ['row', 'column', 'grid', 'free'];
const LAYOUT_LABELS: Record<LayoutMode, string> = { row: '行', column: '列', grid: '网格', free: '自由' };

export function PropertiesPanel({ doc, device, selectedId, pageRootId, onGesture, onInsertGridBefore }: {
  doc: DesignDoc; device: Device; selectedId: string | null; pageRootId: string;
  onGesture: (commands: readonly EditCommand[]) => void;
  onInsertGridBefore?: () => void;
}) {
  const [error, setError] = useState('');
  const [desktopScope, setDesktopScope] = useState<'base' | 'desktop'>('base');
  const node = selectedId ? doc.nodes[selectedId] : undefined;
  if (!node) return <div className="se-right"><section className="se-panel">
    <h2>属性</h2>
    <p>未选中节点。点击画布或左侧树选择；页面根容器也可选中并调整布局。</p>
  </section></div>;

  const hasDesktopOverride = Boolean(node.overrides.desktop && Object.keys(node.overrides.desktop).length);
  const scope: 'base' | Device = device === 'desktop' ? (hasDesktopOverride ? desktopScope : 'base') : device;
  const scopeStyle = scope === 'base' ? node.style : node.overrides[scope] ?? {};
  const isContainer = node.componentId.startsWith('layout.');
  const isRoot = doc.pages.some(page => page.rootNodeId === node.id);
  const parent = parentOf(doc, node.id);
  const catalog = PAGE_CATALOG.find(entry => entry.id === node.componentId);
  const resolved = resolveStyle(node, device);

  const run = (commands: readonly EditCommand[]) => {
    try { setError(''); onGesture(commands); }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)); }
  };
  const setStyle = (patch: StylePatch) => run([{ type: 'set-style', nodeId: node.id, device: scope, patch }]);
  const resetKeys = (keys: (keyof StylePatch)[]) => run([{ type: 'reset-style', nodeId: node.id, device: scope, keys }]);
  const setProps = (patch: Record<string, Json>) => {
    // Single boundary validation of the merged props; typed command follows.
    const definition = getDefinition(node.componentId);
    if (!definition) { setError(`未知组件 ${node.componentId}，未修改。`); return; }
    try { definition.validateProps({ ...node.props, ...patch }); }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)); return; }
    setError('');
    onGesture([{ type: 'set-props', nodeId: node.id, patch }]);
  };

  return <div className="se-right" key={`${node.id}:${device}:${scope}`}>
    {error && <p className="se-feedback" role="alert" data-error>{error}</p>}
    <section className="se-panel">
      <div className="se-nodehead">
        <h2>{catalog?.title ?? getDefinition(node.componentId)?.title ?? node.componentId}</h2>
        <code>{node.id}{node.sourceCartId ? ` · 来源 ${node.sourceCartId}` : ' · 布局容器'}</code>
      </div>
      {onInsertGridBefore && <Button onClick={onInsertGridBefore}>在此内容前添加浅网格标题区</Button>}
      <p className="se-scope">
        {device === 'desktop'
          ? <>写入范围：<strong>{scope === 'desktop' ? '桌面覆盖' : '基础样式（全部设备共享）'}</strong>{hasDesktopOverride && <>；该节点存在旧<strong>桌面覆盖</strong>
            <select aria-label="桌面编辑范围" value={desktopScope} onChange={event => setDesktopScope(event.target.value as 'base' | 'desktop')}>
              <option value="base">编辑基础样式</option>
              <option value="desktop">编辑桌面覆盖</option>
            </select></>}
          </> : <>写入范围：<strong>{DEVICE_LABELS[device]}覆盖（{scopeForDevice(device)}）</strong>，不影响基础样式</>}
      </p>
      {device === 'desktop' && hasDesktopOverride && (scope === 'base'
        ? <p className="se-warning" role="status">桌面覆盖字段（{Object.keys(node.overrides.desktop!).join(', ')}）会遮住同名基础样式：桌面上拖动/改尺寸可能看起来没生效，但平板、手机已按基础样式变化。请显式切换「编辑桌面覆盖」或重置桌面覆盖，本编辑器不会替你清除。</p>
        : <p className="se-warning" role="status">正在编辑桌面覆盖；它优先于基础样式，只影响桌面设备。重置后回到基础样式。</p>)}
      {!isContainer && catalog && <div className="se-section">
        <h3>组件属性</h3>
        {catalog.id === 'ArticleList' && <p className="sc-muted">填写文章标题和摘要。留空标题会显示示例文章；自定义标题没有摘要时会提示尚未填写。</p>}
        {catalog.id === 'SiteHeader' && <p className="sc-muted">选择目标页后，运行预览可跨页；标签留空用页面名称。不配置时保留演示栏目。</p>}
        {catalog.fields.map(field => {
          if (field.pageNavigation !== 'target') return <PropsField key={field.key} field={field} value={node.props[field.key]} onCommit={setProps} />;
          const target = String(node.props[field.key] ?? '');
          return <label key={field.key}>{field.label}
            <select aria-label={field.label} value={target} onChange={event => setProps({ [field.key]: event.target.value })}>
              <option value="">不配置</option>
              {target && !doc.pages.some(page => page.id === target) && <option value={target} disabled>目标页已不可用</option>}
              {doc.pages.map(page => <option key={page.id} value={page.id}>{page.title || '未命名页面'}</option>)}
            </select>
          </label>;
        })}
      </div>}
      {isContainer && <div className="se-section">
        <h3>布局模式</h3>
        <p>模式是结构，对全部设备生效；尺寸与位置才有设备覆盖。</p>
        <div className="se-radio-row" role="radiogroup" aria-label="布局模式">
          {LAYOUT_MODES.map(mode => <label key={mode}>
            <input type="radio" name="se-layout-mode" value={mode} checked={node.componentId === `layout.${mode}`}
              onChange={() => {
                if (mode === 'free') {
                  const width = typeof node.style.width === 'number' && node.style.width > 0 ? node.style.width : 720;
                  const height = typeof node.style.height === 'number' && node.style.height > 0 ? node.style.height : 480;
                  run([{ type: 'set-layout', nodeId: node.id, mode, style: { widthMode: 'fixed', width, heightMode: 'fixed', height } }]);
                } else run([{ type: 'set-layout', nodeId: node.id, mode }]);
              }} />
            {LAYOUT_LABELS[mode]}
          </label>)}
        </div>
        {node.componentId === 'layout.grid' && <NumberField label="列数（1–4）" value={Number(node.props.columns) || 2} min={1} max={4}
          onCommit={value => run([{ type: 'set-layout', nodeId: node.id, mode: 'grid', columns: value }])} />}
        {node.componentId === 'layout.row' && (node.children.length === 2
          ? <>
            <div className="se-radio-row" role="radiogroup" aria-label="主辅分配">
              {[2, 3].map(ratio => <label key={ratio}><input type="radio" name="se-row-ratio" value={ratio} checked={node.props.mainRatio === ratio}
                onChange={() => run([{ type: 'set-props', nodeId: node.id, patch: { mainRatio: ratio, mainIndex: Number(node.props.mainIndex) === 1 ? 1 : 0 } }])} />{ratio}:1</label>)}
              <label><input type="radio" name="se-row-ratio" value="plain" checked={node.props.mainRatio === undefined}
                onChange={() => run([{ type: 'set-layout', nodeId: node.id, mode: 'row' }])} />普通行</label>
            </div>
            <div className="se-radio-row" role="radiogroup" aria-label="主内容位置">
              {[0, 1].map(index => <label key={index}><input type="radio" name="se-row-main" value={index} checked={node.props.mainIndex === index}
                onChange={() => run([{ type: 'set-props', nodeId: node.id, patch: { mainRatio: Number(node.props.mainRatio) === 3 ? 3 : 2, mainIndex: index } }])} />{index === 0 ? '主内容在前' : '主内容在后'}</label>)}
            </div>
          </>
          : <p className="se-warning">主辅分配需要恰好两个子区（当前 {node.children.length} 个），已按普通行显示。</p>)}
      </div>}
      <div className="se-section">
        <h3>自由定位</h3>
        {resolved.position === 'free'
          ? <>
            <p>坐标相对所属容器内容区；此处显示并保存原始坐标。</p>
            <div className="se-grid2">
              <NumberField label="x" value={resolved.x ?? 0} onCommit={value => setStyle({ position: 'free', x: value })} />
              <NumberField label="y" value={resolved.y ?? 0} onCommit={value => setStyle({ position: 'free', y: value })} />
            </div>
          </>
          : <p>当前为文档流定位；把节点拖入自由容器即可获得 x/y 自由坐标。</p>}
      </div>
      <div className="se-section">
        <h3>通用样式</h3>
        <div className="se-grid2">
          <label>宽度模式
            <select value={scopeStyle.widthMode ?? ''} onChange={event => { const next = event.target.value as StylePatch['widthMode'] | ''; if (next) setStyle({ widthMode: next }); else resetKeys(['widthMode']); }}>
              <option value="">未设置</option><option value="auto">auto</option><option value="fill">fill</option><option value="fixed">fixed</option>
            </select>
          </label>
          <NumberField label="宽度 px" value={scopeStyle.width} min={1} onCommit={value => setStyle({ widthMode: 'fixed', width: value })} onReset={node.componentId === 'layout.free' && scope === 'base' ? undefined : () => resetKeys(['width', 'widthMode'])} />
          <label>高度模式
            <select value={scopeStyle.heightMode ?? ''} onChange={event => { const next = event.target.value as StylePatch['heightMode'] | ''; if (next) setStyle({ heightMode: next }); else resetKeys(['heightMode']); }}>
              <option value="">未设置</option><option value="auto">auto</option><option value="fixed">fixed</option>
            </select>
          </label>
          <NumberField label="高度 px" value={scopeStyle.height} min={1} onCommit={value => setStyle({ heightMode: 'fixed', height: value })} onReset={node.componentId === 'layout.free' && scope === 'base' ? undefined : () => resetKeys(['height', 'heightMode'])} />
          <NumberField label="padding 0–96" value={scopeStyle.padding} min={0} max={96} onCommit={value => setStyle({ padding: value })} onReset={() => resetKeys(['padding'])} />
          <NumberField label="gap 0–96" value={scopeStyle.gap} min={0} max={96} onCommit={value => setStyle({ gap: value })} onReset={() => resetKeys(['gap'])} />
          <NumberField label="圆角 0–48" value={scopeStyle.radius} min={0} max={48} onCommit={value => setStyle({ radius: value })} onReset={() => resetKeys(['radius'])} />
          <NumberField label="字号 12–96" value={scopeStyle.fontSize} min={12} max={96} onCommit={value => setStyle({ fontSize: value })} onReset={() => resetKeys(['fontSize'])} />
          <label>字重
            <select value={scopeStyle.fontWeight ?? ''} onChange={event => { const next = event.target.value; if (next) setStyle({ fontWeight: Number(next) as StylePatch['fontWeight'] }); else resetKeys(['fontWeight']); }}>
              <option value="">未设置</option>{WEIGHTS.map(weight => <option key={weight} value={weight}>{weight}</option>)}
            </select>
          </label>
          <label>字体角色
            <select value={scopeStyle.fontFamily ?? ''} onChange={event => { const next = event.target.value as StylePatch['fontFamily'] | ''; if (next) setStyle({ fontFamily: next }); else resetKeys(['fontFamily']); }}>
              <option value="">未设置</option>{(Object.keys(FONT_LABELS) as NonNullable<StylePatch['fontFamily']>[]).map(family => <option key={family} value={family}>{FONT_LABELS[family]}</option>)}
            </select>
          </label>
        </div>
        <PaintField label="文字颜色" value={scopeStyle.color} fallback={resolveStyle(node, device).color} onSet={paint => setStyle({ color: paint })} onReset={() => resetKeys(['color'])} />
        <PaintField label="背景颜色" value={scopeStyle.background} fallback={resolveStyle(node, device).background} onSet={paint => setStyle({ background: paint })} onReset={() => resetKeys(['background'])} />
      </div>
      <div className="se-section">
        <h3>设备覆盖</h3>
        <ul className="se-override-list">
          {(['desktop', 'tablet', 'mobile'] as Device[]).map(item => {
            const keys = Object.keys(node.overrides[item] ?? {});
            return <li key={item}>
              <span>{DEVICE_LABELS[item]}覆盖 <code>{keys.length ? keys.join(', ') : '无'}</code></span>
              {keys.length > 0 && item !== scope && <button type="button" className="se-chipbtn"
                onClick={() => run([{ type: 'reset-style', nodeId: node.id, device: item }])}>重置{DEVICE_LABELS[item]}覆盖</button>}
              {keys.length > 0 && item === scope && <button type="button" className="se-chipbtn"
                onClick={() => run([{ type: 'reset-style', nodeId: node.id, device: item }])}>重置当前编辑范围</button>}
            </li>;
          })}
        </ul>
        <button type="button" className="se-chipbtn" onClick={() => run([{ type: 'reset-node-style', nodeId: node.id }])}>
          恢复节点默认样式（全部设备）
        </button>
        <p>同时清除基础与全部设备覆盖；自由容器仅保留必需的基础宽高。props、子树与来源不变。</p>
      </div>
      <div className="se-section">
        <h3>操作</h3>
        <div className="se-actions">
          {!isRoot && parent && <>
            <label>移入目标容器（含跨页）
              <select aria-label="移入目标容器" value="" onChange={event => {
                const target = doc.nodes[event.target.value];
                if (target) run([{ type: 'move', nodeId: node.id, parentId: target.id, index: target.children.filter(id => id !== node.id).length }]);
              }}>
                <option value="">选择目标…</option>
                {Object.values(doc.nodes).filter(target => target.componentId.startsWith('layout.') && target.id !== parent.id && !nodeInSubtree(doc, node.id, target.id)).map(target =>
                  <option key={target.id} value={target.id}>{containerTitle(doc, target.id)} · {target.id}</option>)}
              </select>
            </label>
            <button type="button" className="se-chipbtn" onClick={() => run([{ type: 'duplicate', nodeId: node.id }])}>复制节点</button>
            <button type="button" className="se-chipbtn" onClick={() => run([{ type: 'remove', nodeId: node.id }])}>删除节点</button>
            <button type="button" className="se-chipbtn" disabled={parent.children.indexOf(node.id) === parent.children.length - 1}
              onClick={() => run([{ type: 'move', nodeId: node.id, parentId: parent.id, index: parent.children.indexOf(node.id) + 1 }])}>上移一层</button>
            <button type="button" className="se-chipbtn" disabled={parent.children.indexOf(node.id) === 0}
              onClick={() => run([{ type: 'move', nodeId: node.id, parentId: parent.id, index: parent.children.indexOf(node.id) - 1 }])}>下移一层</button>
            {parent.id !== pageRootId && <button type="button" className="se-chipbtn"
              onClick={() => run([{ type: 'move', nodeId: node.id, parentId: pageRootId, index: doc.nodes[pageRootId]!.children.length }])}>移入当前页根部</button>}
          </>}
          {isRoot && <p className="se-warning">页面根容器不可移动、复制或删除。</p>}
        </div>
        <p>自由区域后项绘制在上层；「上移/下移一层」即调整层级并可撤销。</p>
      </div>
    </section>
  </div>;
}

function PropsField({ field, value, onCommit }: { field: Field; value: Json | undefined; onCommit: (patch: Record<string, Json>) => void }) {
  if (field.type === 'boolean') {
    return <label className="se-fieldrow"><input type="checkbox" checked={value === true} onChange={event => onCommit({ [field.key]: event.target.checked })} />{field.label}</label>;
  }
  if (field.type === 'string' && field.options) {
    return <label>{field.label}<select value={String(value ?? '')} onChange={event => onCommit({ [field.key]: event.target.value })}>
      {field.options.map(option => <option key={option} value={option}>{field.optionLabels?.[option] ?? option}</option>)}
    </select></label>;
  }
  if (field.type === 'number') {
    return <NumberField label={field.label} value={typeof value === 'number' ? value : undefined} min={field.min} max={field.max}
      onCommit={next => onCommit({ [field.key]: next })} />;
  }
  return <TextField label={field.label} value={typeof value === 'string' ? value : ''} onCommit={next => onCommit({ [field.key]: next })} />;
}

/**
 * Drafts resync when the external value changes (undo, device or base/desktop scope switch),
 * so a stale blur can never write the old scope's value into the newly selected scope.
 * Enter commits, Esc cancels the partial input, blur commits.
 */
function TextField({ label, value, onCommit }: { label: string; value: string; onCommit: (value: string) => void }) {
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  if (synced !== value) { setSynced(value); setDraft(value); }
  const commit = () => { if (draft !== value) onCommit(draft); };
  return <label>{label}<input value={draft} onChange={event => setDraft(event.target.value)} onBlur={commit}
    onKeyDown={event => {
      if (event.nativeEvent.isComposing) return;
      if (event.key === 'Enter') event.currentTarget.blur();
      if (event.key === 'Escape') { event.stopPropagation(); setDraft(value); }
    }} /></label>;
}

function NumberField({ label, value, min, max, onCommit, onReset }: {
  label: string; value: number | undefined; min?: number; max?: number;
  onCommit: (value: number) => void; onReset?: () => void;
}) {
  const external = value === undefined ? '' : String(value);
  const [draft, setDraft] = useState(external);
  const [synced, setSynced] = useState(external);
  if (synced !== external) { setSynced(external); setDraft(external); }
  const commit = () => {
    if (draft.trim() === '') { if (value !== undefined && onReset) onReset(); return; }
    const next = Number(draft);
    if (!Number.isFinite(next) || !Number.isInteger(next) || (min !== undefined && next < min) || (max !== undefined && next > max)) return;
    if (next !== value) onCommit(next);
    else setDraft(external);
  };
  return <div className="se-fieldrow">
    <label>{label}<input type="number" value={draft} min={min} max={max}
      onChange={event => setDraft(event.target.value)} onBlur={commit}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Enter') event.currentTarget.blur();
        if (event.key === 'Escape') { event.stopPropagation(); setDraft(external); }
      }}
      placeholder={value === undefined ? '未设置' : undefined} /></label>
    {onReset && value !== undefined && <button type="button" className="se-chipbtn" title="清除该字段" onClick={() => { setDraft(''); onReset(); }}>↺</button>}
  </div>;
}

function PaintField({ label, value, fallback, onSet, onReset }: {
  label: string; value: Paint | undefined; fallback: Paint | undefined; onSet: (paint: Paint) => void; onReset: () => void;
}) {
  const current = value ?? fallback;
  return <div className="se-fieldrow">
    <label>{label}
      <div className="se-color-row">
        <select aria-label={`${label} 令牌`} value={value && value.kind === 'token' ? value.name : value?.kind === 'hex' ? 'hex' : ''}
          onChange={event => {
            if (event.target.value === 'hex') onSet({ kind: 'hex', value: current?.kind === 'hex' ? current.value : '#4f46e5' });
            else if (event.target.value) onSet({ kind: 'token', name: event.target.value });
            else onReset();
          }}>
          <option value="">未设置（默认）</option>
          {COLOR_TOKENS.map(token => <option key={token} value={token}>{token.replace('color.', '')}</option>)}
          <option value="hex">自定义 #RRGGBB</option>
        </select>
        {value?.kind === 'hex' && <input type="color" className="se-color-input" aria-label={`${label} 十六进制`}
          value={value.value} onChange={event => onSet({ kind: 'hex', value: event.target.value })} />}
        {value?.kind === 'token' && <code style={{ alignSelf: 'center', fontSize: 11, color: 'var(--pui-color-muted)' }}>{value.name}</code>}
      </div>
    </label>
    {value && <button type="button" className="se-chipbtn" title="清除该颜色" onClick={onReset}>↺</button>}
  </div>;
}
