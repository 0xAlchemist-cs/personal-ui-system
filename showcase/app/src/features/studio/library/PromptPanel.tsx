import { useRef, useState } from 'react';
import { buildComponentPrompt, type ComponentPromptFacts } from './prompt';
import './library.css';

export function PromptPanel({ facts }: { facts: ComponentPromptFacts }) {
  const text = buildComponentPrompt(facts);
  const fullText = useRef<HTMLDetailsElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [result, setResult] = useState({ text: '', message: '' });
  const feedback = result.text === text ? result.message : '';
  const [copying, setCopying] = useState(false);
  return <section className="sl-prompt" aria-label={`${facts.title} 专属提示词`}>
    <div className="sl-prompt-heading"><div><h3>用到你的项目</h3></div><button type="button" className="sl-button sl-primary" disabled={copying} onClick={async () => {
      setCopying(true);
      try { await navigator.clipboard.writeText(text); setResult({ text, message: '已复制完整提示词' }); }
      catch { setResult({ text, message: '未能访问剪贴板，已选中文本。请按 Ctrl+C / ⌘C，或长按复制。' }); if (fullText.current) fullText.current.open = true; textarea.current?.focus(); textarea.current?.select(); }
      finally { setCopying(false); }
    }}>{copying ? '复制中…' : '复制提示词'}</button></div>
    <p className="sl-copy-status" role="status">{feedback || '喜欢这个效果？复制提示词，交给你的开发助手实现。'}</p>
    <details className="sl-parameters"><summary>参数与示例 · {facts.parameters.length} 项</summary>{facts.parameters.length ? <dl>{facts.parameters.map(parameter => <div key={parameter.name}><dt>{parameter.name}</dt><dd>{parameter.meaning}<br /><code>{parameter.example}</code></dd></div>)}</dl> : <p>没有公开参数。</p>}</details>
    <details ref={fullText} className="sl-full-text"><summary>查看完整提示词</summary><label className="sl-text-label">可选中并手动复制<textarea ref={textarea} aria-label="完整中文提示词" readOnly value={text} spellCheck={false} /></label></details>
    <p className="sl-source">来源许可：<a href={facts.source.licenseUrl} target="_blank" rel="noreferrer">{facts.source.license} ↗</a> · <a href={`${facts.source.repository}/tree/${facts.source.commit}`} target="_blank" rel="noreferrer">固定源码 ↗</a></p>
  </section>;
}
