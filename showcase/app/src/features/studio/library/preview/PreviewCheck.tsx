import { useCallback, useRef, useState } from 'react';
import { previewComponents } from '../sources/magicui/metadata';
import { PreviewFrame } from './PreviewFrame';
type RepresentativeId = keyof typeof previewComponents;

// A bounded S01 integration bench, not a new gallery route or a product navigation change.
export function PreviewCheck() {
  const [selected, setSelected] = useState<RepresentativeId | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const close = useCallback(() => { setSelected(null); trigger.current?.focus(); }, []);
  return <main className="preview-check">
    <p className="preview-kicker">S01 / INTEGRATION CHECK</p><h1>三个真实组件，一个隔离入口。</h1>
    <p className="demo-caption">点击打开独立 iframe，按 Escape 返回。图库接入属于下一阶段。</p>
    <nav aria-label="S01 代表组件">{(Object.keys(previewComponents) as RepresentativeId[]).map(id => <button className="preview-button" key={id} onClick={event => { trigger.current = event.currentTarget; setSelected(id); }}>{previewComponents[id].title}</button>)}</nav>
    {selected && <PreviewFrame key={selected} id={selected} title={previewComponents[selected].title} onClose={close} />}
  </main>;
}
