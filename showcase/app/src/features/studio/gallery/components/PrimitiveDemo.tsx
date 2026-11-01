import { Avatar, Button, Checkbox, DatePicker, Input, Progress, Radio, Select, Skeleton, Slider, Switch, Tabs, Tag, Tooltip } from 'antd';
import { useContext, useEffect, useId, useState } from 'react';
import dayjs from 'dayjs';
import type { Json } from '../../document/types';
import { PreviewRuntime } from '../runtime';

export function PrimitiveDemo({ id, props: p }: { id: string; props: Record<string, Json> }) {
  const inputId = useId();
  const { active, reducedMotion } = useContext(PreviewRuntime);
  const [text, setText] = useState(String(p.initialValue ?? ''));
  const [checked, setChecked] = useState(Boolean(p.initialChecked));
  const [value, setValue] = useState(Number(p.initialValue ?? 0));
  const [tab, setTab] = useState(String(p.initialTab));
  const [loading, setLoading] = useState(Boolean(p.initialLoading));
  const [running, setRunning] = useState(false);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (id !== 'Progress' || !running || !active || reducedMotion || value >= 100) return;
    const timer = window.setInterval(() => setValue(current => Math.min(100, current + 5)), 500);
    return () => window.clearInterval(timer);
  }, [id, running, active, reducedMotion, value]);
  const label = String(p.label ?? '');
  let demo;
  switch (id) {
    case 'Button': demo = <><Button type="primary" disabled={Boolean(p.disabled)} onClick={() => setCount(count + 1)}>{label}</Button><p role="status">已执行 {count} 次 · 本地演示</p></>; break;
    case 'IconButton': demo = <><Button shape="circle" aria-label={label} aria-pressed={checked} onClick={() => setChecked(!checked)}>{checked ? '★' : '☆'}</Button><p role="status">{checked ? '已收藏' : '未收藏'}</p></>; break;
    case 'TextInput': case 'TextArea': demo = <><label htmlFor={inputId}>{label}</label>{id === 'TextInput' ? <Input id={inputId} value={text} onChange={e => setText(e.target.value)} /> : <Input.TextArea id={inputId} rows={3} value={text} onChange={e => setText(e.target.value)} />}<p role="status">当前内容：{text || '空'}</p></>; break;
    case 'Select': demo = <><label htmlFor={inputId}>{label}</label><Select id={inputId} value={text} onChange={setText} options={['设计', '工程', '内容'].map(value => ({ label: value, value }))} /><p role="status">已选择：{text}</p></>; break;
    case 'Checkbox': demo = <Checkbox checked={checked} onChange={e => setChecked(e.target.checked)}>{label}</Checkbox>; break;
    case 'RadioGroup': demo = <fieldset><legend>{label}</legend><Radio.Group value={text} onChange={e => setText(e.target.value)} options={['舒适', '紧凑']} /></fieldset>; break;
    case 'Switch': demo = <><label htmlFor={inputId}>{label}</label><Switch id={inputId} checked={checked} onChange={setChecked} /><p role="status">{checked ? '通知已开启' : '通知已关闭'}</p></>; break;
    case 'Slider': demo = <><label id={inputId}>{label}</label><Slider value={value} onChange={setValue} ariaLabelledByForHandle={inputId} /><output>{value}%</output></>; break;
    case 'DatePicker': demo = <><label htmlFor={inputId}>{label}</label><DatePicker id={inputId} defaultPickerValue={dayjs('2026-01-01')} showNow={false} placeholder="请选择日期" onChange={(_, date) => setText(String(date ?? ''))} /><p role="status">{text ? `已选择：${text}` : '尚未选择日期'}</p></>; break;
    case 'Tabs': demo = <Tabs activeKey={tab} onChange={setTab} animated={!reducedMotion} items={[{ key: 'overview', label: '概览', children: <p>{label}：查看当前项目的主要内容。</p> }, { key: 'details', label: '详细信息', children: <p>详细信息：所有数据仅用于本地界面演示。</p> }]} />; break;
    case 'Tag': demo = <Tag>{label}</Tag>; break;
    case 'Avatar': demo = <Avatar size={64} aria-label={label}>{label}</Avatar>; break;
    case 'Tooltip': demo = <Tooltip title={String(p.description)} trigger={['hover', 'focus']}><Button>{label}</Button></Tooltip>; break;
    case 'Skeleton': demo = <><Skeleton active={active && !reducedMotion} loading={loading} paragraph={{ rows: 2 }}><h3>内容已加载</h3><p>这是本地演示内容。</p></Skeleton><Button onClick={() => setLoading(!loading)}>{loading ? '完成加载' : '重新加载'}</Button></>; break;
    case 'Progress': demo = <><Progress aria-label="本地任务进度" percent={value} /><div className="sg-actions"><Button disabled={reducedMotion || value >= 100} onClick={() => setRunning(!running)}>{running ? '暂停' : '启动'}</Button><Button disabled={value >= 100} onClick={() => setValue(Math.min(100, value + 10))}>推进 10%</Button></div><p role="status">{value >= 100 ? '本地任务完成' : reducedMotion ? '减少动态效果：请手动推进' : running && active ? '正在演示' : '已暂停'}</p></>; break;
  }
  return <div className="sg-primitive">{demo}</div>;
}
