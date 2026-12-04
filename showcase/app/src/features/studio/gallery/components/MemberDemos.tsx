import { Button } from 'antd';
import { useRef, useState } from 'react';
import { EditMemberDialog } from '../../../members/EditMemberDialog';
import { MemberFilters } from '../../../members/MemberFilters';
import { MemberTable } from '../../../members/MemberTable';
import { DEFAULT_QUERY, queryMembers } from '../../../members/member-query';
import { mockMembers } from '../../../members/mock-members';
import type { Member } from '../../../members/types';
import '../../../members/members.css';

export function MemberDemos({ id, title }: { id: string; title: string }) {
  const [members, setMembers] = useState([...mockMembers]);
  const [query, setQuery] = useState({ ...DEFAULT_QUERY });
  const [editing, setEditing] = useState<Member | null>(null);
  const [status, setStatus] = useState('');
  const trigger = useRef<HTMLElement | null>(null);
  const result = queryMembers(members, query);
  return <section className="sg-member-demo"><h2>{title}</h2><p className="sg-muted">固定30条演示记录 · 修改仅在当前预览内生效</p>
    {id === 'EditDialog' ? <><p>{members[0]!.name} · {members[0]!.email}</p><Button onClick={e => { trigger.current = e.currentTarget; setEditing(members[0]!); }}>打开编辑弹窗</Button></> : <>
      <MemberFilters query={query} onChange={patch => setQuery({ ...query, ...patch, page: 1 })} onClear={() => setQuery({ ...DEFAULT_QUERY })} />
      {id === 'SearchFilters' ? <><p role="status">匹配 {result.total} 条演示记录</p><ul>{result.rows.slice(0, 3).map(row => <li key={row.id}>{row.name} · {row.email}</li>)}</ul></> : <MemberTable {...result} sort={query.sort} hasMembers onPageChange={page => setQuery({ ...query, page })} onSortChange={sort => setQuery({ ...query, sort })} onEdit={(member, element) => { trigger.current = element; setEditing(member); }} onClearFilters={() => setQuery({ ...DEFAULT_QUERY })} />}
    </>}
    <EditMemberDialog member={editing} open={editing !== null} onCancel={() => setEditing(null)} onAfterClose={() => trigger.current?.focus()} onSave={values => {
      setMembers(members.map(member => member.id === editing?.id ? { ...member, ...values } : member));
      setStatus('已保存到当前预览'); setEditing(null);
    }} />
    <p role="status">{status}</p>
  </section>;
}
