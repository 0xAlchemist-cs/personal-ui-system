import { Avatar, Breadcrumb, Button, Collapse, Form, Input, Pagination, Switch } from 'antd';
import { useContext, useId, useState } from 'react';
import type { Json } from '../../document/types';
import { mockMembers } from '../../../members/mock-members';
import { MemberDemos } from './MemberDemos';
import { articleSlots, siteHeaderLinks } from '../catalog';
import { PreviewRuntime } from '../runtime';

const articles = ['让组件先回答一个问题', '在布局中保留阅读节奏', '让状态反馈靠近操作'];
export function SectionDemo({ id, props: p }: { id: string; props: Record<string, Json> }) {
  const [selected, setSelected] = useState('概览');
  const [expanded, setExpanded] = useState(false);
  const [slide, setSlide] = useState(0);
  const [page, setPage] = useState(Number(p.initialPage ?? 1));
  const [feedback, setFeedback] = useState('');
  const uid = useId();
  const { navigation } = useContext(PreviewRuntime);
  const title = String(p.title ?? '');
  const description = String(p.description ?? '');
  if (['SearchFilters', 'DataTable', 'EditDialog'].includes(id)) return <MemberDemos id={id} title={title} />;
  switch (id) {
    case 'SiteHeader': {
      const links = siteHeaderLinks.filter(link => p[link.target]);
      const currentPage = navigation?.pages.find(page => page.id === navigation.pageId);
      return <header className="sg-site-header"><strong>{title}</strong>
        <Button className="sg-mobile-menu" aria-expanded={expanded} aria-controls={`${uid}-site-nav`} onClick={() => setExpanded(!expanded)}>菜单</Button>
        <nav id={`${uid}-site-nav`} aria-label="站点导航" className={expanded ? 'is-expanded' : ''}>
          {links.length ? links.map(link => {
            const target = navigation?.pages.find(page => page.id === p[link.target]);
            const text = String(p[link.label] ?? '').trim() || target?.title || '未命名页面';
            const current = Boolean(target && target.id === navigation?.pageId);
            return <Button key={link.target} aria-current={current ? 'page' : undefined} type={current ? 'primary' : 'text'}
              disabled={!target} aria-disabled={target && !navigation?.onNavigate ? true : undefined} onClick={() => {
                if (!target || !navigation?.onNavigate) return;
                if (current) { if (expanded) setExpanded(false); return; }
                navigation.onNavigate(target.id);
              }}>{text}{!target && '（目标不可用）'}</Button>;
          }) : ['概览', '组件', '笔记'].map(item => <Button key={item} aria-current={selected === item ? 'page' : undefined} type={selected === item ? 'primary' : 'text'} onClick={() => setSelected(item)}>{item}</Button>)}
        </nav>
        <p role="status">当前：{links.length ? currentPage?.title || '无页面' : selected}</p>
      </header>;
    }
    case 'SiteFooter': return <footer><h2>{title}</h2><p>关于界面设计与前端工程的个人笔记。</p><div className="sg-actions">{['关于本站', '使用说明'].map(item => <Button key={item} onClick={() => setFeedback(`${item}：此站点用于本地界面练习。`)}>{item}</Button>)}</div><p role="status">{feedback}</p><small>演示内容 · 2026</small></footer>;
    case 'Hero': {
      // composition only swaps the real DOM order of the two zones; copy and carousel stay untouched.
      const heroText = <div><span className="sg-eyebrow">UI STUDIO / 真实组件</span><h2>{title}</h2><p>{description}</p><Button type="primary" onClick={() => setFeedback('开始了解：选择一个条目，打开真实预览。')}>开始了解</Button><p role="status">{feedback}</p></div>;
      const heroMedia = <div className="sg-hero-panel" aria-roledescription="轮播" aria-label="使用步骤"><small>0{slide + 1} / 03 · 手动轮播</small><h3>{['先看真实效果', '再试交互细节', '留下合适的组件'][slide]}</h3><p>{['封面来自同一份运行代码。', '输入、切换与反馈都可操作。', '明确用途，保持结构清楚。'][slide]}</p><Button onClick={() => setSlide((slide + 1) % 3)}>下一项</Button></div>;
      return <section className={`sg-hero sg-hero--${p.composition}`}>{p.composition === 'media-text' ? <>{heroMedia}{heroText}</> : <>{heroText}{heroMedia}</>}</section>;
    }
    case 'FeatureGrid': return <section><h2>{title}</h2><div className="sg-feature-grid" style={{ gridTemplateColumns: `repeat(${p.columns}, minmax(0, 1fr))` }}>{['看清用途', '体验状态', '保留选择'].map((text, index) => <article key={text}><span className="sg-eyebrow">0{index + 1}</span><h3>{text}</h3><p>{['用真实内容理解组件的职责。', '在现场预览输入、切换与反馈。', '记录适合当前任务的组件属性。'][index]}</p></article>)}</div></section>;
    case 'PricingSection': return <section><h2>{title}</h2><p className="sg-muted">方案内容仅为界面演示，不售卖服务。</p><div className="sg-two-col">{['个人练习', '团队练习'].map((item, i) => <article className="sg-plan" key={item}><h3>{item}</h3><strong>{i === 0 ? '本地整理' : '共同讨论'}</strong><p>{i === 0 ? '组件浏览、预览与笔记' : '组件比较、规范与反馈'}</p><Button onClick={() => setFeedback(`已选择：${item}（本地演示）`)}>选择{item}</Button></article>)}</div><p role="status">{feedback}</p></section>;
    case 'FaqSection': return <section><h2>{title}</h2><Collapse items={[{ key: '1', label: '这些封面来自真实代码吗？', children: <p>是。同一份 renderer 用于截图和现场预览。</p> }, { key: '2', label: '演示会提交数据吗？', children: <p>只在当前预览中运行，不连接后台服务。</p> }]} /></section>;
    case 'ArticleList': return <section><h2>{title}</h2>{articleSlots.map(slot => {
      const custom = String(p[`article${slot}Title`] ?? '').trim();
      const article = custom || articles[slot - 1]!;
      const summary = String(p[`article${slot}Summary`] ?? '').trim() || (custom ? '尚未填写摘要。' : '用清楚的层级组织可复用的界面。');
      return <article className="sg-article-row" key={slot}>
        {!custom && <time dateTime={`2026-01-0${slot}`}>2026-01-0{slot}</time>}
        <Button type="link" onClick={() => setFeedback(`${article}：${summary}`)}>{article}</Button>
      </article>;
    })}<p role="status">{feedback}</p></section>;
    case 'ArticleDetail': return <article className="sg-reading"><span className="sg-eyebrow">界面笔记 / 设计实践</span><h2>{title}</h2><p className="sg-muted"><time dateTime="2026-01-01">2026-01-01</time> · 示例作者</p><p>{String(p.body)}</p><h3>从用途到反馈</h3><p>把最重要的内容放在最容易找到的位置，让每一步操作都有可理解的结果。</p></article>;
    case 'AuthorProfile': return <aside className="sg-profile"><Avatar size={64} aria-label={title}>作</Avatar><div><h2>{title}</h2><p>{description}</p><small>本地演示作者资料</small></div></aside>;
    case 'NewsletterForm': case 'LoginForm': case 'SettingsForm': return <section className="sg-form"><h2>{title}</h2><p className="sg-muted">本地演示 · 不发送数据、不创建账户</p><Form name={`${uid}-form`} layout="vertical" initialValues={{ name: '示例用户', notifications: true }} onFinish={() => setFeedback(id === 'SettingsForm' ? '偏好已保存到当前预览' : id === 'LoginForm' ? '校验通过 · 本地登录演示完成' : '邮箱校验通过 · 本地订阅演示完成')}>
      {id === 'SettingsForm' ? <><Form.Item label="显示名称" name="name" rules={[{ required: true, whitespace: true, message: '请输入显示名称' }]}><Input /></Form.Item><Form.Item label="接收通知" name="notifications" valuePropName="checked"><Switch /></Form.Item></> : <Form.Item label="邮箱" name="email" rules={[{ required: true, type: 'email', message: '请输入有效邮箱' }]}><Input type="email" autoComplete="email" /></Form.Item>}
      {id === 'LoginForm' && <Form.Item label="密码" name="password" rules={[{ required: true, min: 8, message: '请输入至少8位的演示密码' }]}><Input.Password autoComplete="off" /></Form.Item>}
      <Button type="primary" htmlType="submit">{id === 'SettingsForm' ? '保存偏好' : id === 'LoginForm' ? '登录演示' : '订阅演示'}</Button>
    </Form><p role="status">{feedback}</p></section>;
    case 'SidebarNavigation': return <section className="sg-sidebar-demo"><nav aria-label={title}><h2>{title}</h2>{['概览', '成员', '设置'].map(item => <Button key={item} type={selected === item ? 'primary' : 'text'} aria-current={selected === item ? 'page' : undefined} onClick={() => setSelected(item)}>{item}</Button>)}</nav><div><h3>{selected}</h3><p role="status">当前栏目：{selected}</p><p>在导航中选择一个栏目查看对应内容。</p></div></section>;
    case 'BreadcrumbBar': return <nav aria-label="页面层级"><Breadcrumb items={[{ title: <Button type="link" onClick={() => setFeedback('当前层级：工作区')}>工作区</Button> }, { title: <Button type="link" onClick={() => setFeedback('当前层级：成员')}>成员</Button> }, { title }]} /><p role="status">{feedback || `当前层级：${title}`}</p></nav>;
    case 'StatsOverview': return <section><h2>{title}</h2><p className="sg-muted">从固定成员样本计算 · 非商业指标</p><dl className="sg-stats">{[['全部成员', mockMembers.length], ['启用', mockMembers.filter(m => m.status === 'active').length], ['已停用', mockMembers.filter(m => m.status === 'disabled').length]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>;
    case 'PaginationBar': return <nav aria-label="文章列表分页"><p role="status">第 {page} 页 · 文章 {(page - 1) * 10 + 1}–{page * 10} / 30</p><Pagination current={page} total={30} pageSize={10} showSizeChanger={false} onChange={setPage} /></nav>;
    case 'ActivityFeed': return <section><h2>{title}</h2><ol className="sg-feed">{['创建示例项目', '调整组件文字', '完成本地预览'].map((event, i) => <li key={event}><time dateTime={`2026-01-0${i + 1}`}>2026-01-0{i + 1}</time><strong>{event}</strong><span>本地演示记录</span></li>)}</ol></section>;
  }
}
