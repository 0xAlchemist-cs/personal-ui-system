import { useState } from 'react';
import { Terminal, TypingAnimation, AnimatedSpan } from '../../vendor/magicui/terminal';
import { useReducedMotion } from './use-reduced-motion';
export default function TerminalDemo() {
 const reduce=useReducedMotion(),[iteration,setIteration]=useState(0);
 return <section data-effect="terminal" className="w-full max-w-lg"><Terminal key={iteration} sequence={!reduce} startOnView={false}>{reduce?[<span key="command">&gt; preview --local</span>,<span key="result">✓ 本地示例已准备</span>,<span key="notice">未执行任何shell命令</span>]:[<TypingAnimation key="command" duration={75}>&gt; preview --local</TypingAnimation>,<AnimatedSpan key="result" className="text-emerald-600">✓ 本地示例已准备</AnimatedSpan>,<TypingAnimation key="notice" duration={75}>未执行任何shell命令</TypingAnimation>]}</Terminal><button className="mt-6 rounded-lg border px-5 py-3" onClick={()=>setIteration(v=>v+1)}>重播终端演示</button></section>;
}
