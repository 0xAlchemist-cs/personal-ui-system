import { Button } from 'antd';
import { useEffect, useState } from 'react';
import { loadPreferences, setFavorite } from './preferences';
import type { Favorite } from './preferences';

/** Place beside a catalog variant; never writes the cart. */
export function FavoriteButton({ componentId, variantId }: Favorite) {
  const [selected, setSelected] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => { let active = true;
    void loadPreferences().then(prefs => { if (active) setSelected(prefs.favorites.some(item => item.componentId === componentId && item.variantId === variantId)); })
      .catch(failure => { if (active) setError(String(failure)); }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [componentId, variantId]);
  return <span><Button aria-pressed={selected} loading={busy} onClick={async () => {
    setBusy(true); setError('');
    try { await setFavorite({ componentId, variantId }, !selected); setSelected(!selected); }
    catch (failure) { setError(String(failure)); } finally { setBusy(false); }
  }}>{selected ? '取消收藏' : '收藏组件'}</Button>{error && <span role="alert">收藏未保存：{error}</span>}</span>;
}
