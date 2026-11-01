import type { CartItem, PagePlan } from '../document/types';
import { getDefinition } from '../gallery/registry';

export function unassignedReason(item: CartItem): string {
  const def = getDefinition(item.componentId)!;
  if (def.level === 'primitive') return '基础控件缺少页面上下文，请手动选择归属。';
  if (def.roles.some(role => ['header', 'navigation', 'footer'].includes(role))) return '公共区块可跨页复用，请明确勾选页面。';
  return '用途存在多种候选，请手动选择归属。';
}

/** Stable semantic buckets, never a model or one-page-per-control heuristic. */
export function suggestPages(cart: CartItem[]): PagePlan {
  const plan: PagePlan = { pages: [], assignments: {} };
  for (const item of cart) {
    const def = getDefinition(item.componentId)!;
    if (def.level === 'primitive' || def.roles.some(role => ['header', 'navigation', 'footer'].includes(role))) continue;
    const kind = def.defaultPageKind;
    const bucket = kind === 'account' ? 'account'
      : def.scenes.includes('blog') && ['article', 'listing'].includes(kind) ? 'content'
      : kind === 'marketing' ? 'website'
      : def.scenes.some(scene => scene === 'admin' || scene === 'webapp') && ['dashboard', 'listing'].includes(kind) ? 'admin' : null;
    if (!bucket) continue;
    const id = `suggested-${bucket}`;
    if (!plan.assignments[id]) {
      plan.pages.push({ id, title: { account: '账户页', content: '内容页', website: '官网', admin: '管理页' }[bucket], kind });
      plan.assignments[id] = [];
    }
    plan.assignments[id]!.push(item.id);
  }
  return plan;
}
