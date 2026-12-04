import { ArrowUpRight, Bookmark } from 'lucide-react';
import { Button } from './gallery/coss/button';
import { useEffect, useState } from 'react';
import { COMPONENTS, getDefinition } from './gallery/registry';
import { loadPreferences, resolveFavorites, setFavorite } from './storage/preferences';
import type { Preferences } from './storage/preferences';
import './studio-app.css';

/** #/favorites: the preferences-backed favorites list; favorites never write the cart. */
export function StudioFavorites({ onBrowse }: { onBrowse: () => void }) {
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void loadPreferences().then(value => { if (active) setPreferences(value); })
      .catch(failure => { if (active) setError(String(failure)); });
    return () => { active = false; };
  }, []);
  const remove = async (componentId: string, variantId: string) => {
    setBusy(true); setError('');
    try {
      await setFavorite({ componentId, variantId }, false);
      setPreferences(await loadPreferences());
    } catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)); }
    finally { setBusy(false); }
  };
  const favorites = preferences ? resolveFavorites(preferences.favorites, COMPONENTS) : [];
  return <main className="sa-page"><header className="sa-page-head"><span className="sa-eyebrow">UI STUDIO · 本机设计</span><h1>组件收藏</h1>
    <p>收藏独立保存于此浏览器，与购物车和项目无关；失效收藏保留可删。</p></header>
    {error && <p role="alert" className="sa-error">{error}</p>}
    {!preferences ? <p role="status">正在读取收藏…</p> : !favorites.length
      ? <section className="sa-empty-favorites">
        <span className="sa-empty-mark"><Bookmark size={23} aria-hidden="true" /></span>
        <h2>还没有收藏</h2>
        <p>打开组件详情，点「收藏组件」，下次就不用重新找。</p>
        <Button onClick={onBrowse}>去图库逛逛 <ArrowUpRight size={15} aria-hidden="true" /></Button>
      </section>
      : <ul className="sa-favorites">{favorites.map(item => <li key={`${item.componentId}/${item.variantId}`}>
        <span>{getDefinition(item.componentId)?.title ?? item.componentId} · {item.variantId}{!item.available && ' · 已失效'}</span>
        <Button disabled={busy} onClick={() => void remove(item.componentId, item.variantId)}>移除收藏</Button>
      </li>)}</ul>}
  </main>;
}
