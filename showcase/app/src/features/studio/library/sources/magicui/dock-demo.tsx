import { useState } from 'react';
import { Home, Pencil, Calendar, Mail } from 'lucide-react';
import { Dock, DockIcon } from '../../vendor/magicui/dock';
import { useReducedMotion } from './use-reduced-motion';
const items=[{label:'首页',Icon:Home},{label:'笔记',Icon:Pencil},{label:'日历',Icon:Calendar},{label:'消息',Icon:Mail}];
export default function DockDemo() {
 const reduce=useReducedMotion(),[selected,setSelected]=useState('首页');
 return <section data-effect="dock" className="text-center"><h2 className="text-5xl font-semibold">A place for your tools</h2><Dock iconSize={44} iconMagnification={72} iconDistance={140} disableMagnification={reduce}>{items.map(({label,Icon})=><DockIcon key={label} className="bg-violet-100 text-violet-950"><button className="flex size-8 items-center justify-center rounded-full" aria-label={label} onClick={()=>setSelected(label)}><Icon className="size-5"/></button></DockIcon>)}</Dock><p className="mt-8" aria-live="polite">当前选择：{selected} · 本地操作</p></section>;
}
