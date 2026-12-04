import type { ComponentDefinition } from '../document/types';
import { transaction } from './database';

export type Favorite = { componentId: string; variantId: string };
export type Preferences = { favorites: Favorite[]; lastOpenProject: string | null };
const empty = (): Preferences => ({ favorites: [], lastOpenProject: null });

export function loadPreferences(): Promise<Preferences> {
  return transaction('preferences', 'readonly', (store, result) => {
    const request = store.get('personal');
    request.onsuccess = () => result((request.result as Preferences | undefined) ?? empty());
  });
}

export function setFavorite(favorite: Favorite, selected: boolean): Promise<void> {
  return transaction('preferences', 'readwrite', (store, result) => {
    const request = store.get('personal');
    request.onsuccess = () => {
      const preferences: Preferences = request.result ?? empty();
      preferences.favorites = preferences.favorites.filter(item => item.componentId !== favorite.componentId || item.variantId !== favorite.variantId);
      if (selected) preferences.favorites.push({ ...favorite });
      store.put(preferences, 'personal'); result(undefined);
    };
  });
}

export function setLastOpenProject(id: string | null): Promise<void> {
  return transaction('preferences', 'readwrite', (store, result) => {
    const request = store.get('personal');
    request.onsuccess = () => {
      store.put({ ...(request.result ?? empty()), lastOpenProject: id }, 'personal'); result(undefined);
    };
  });
}

/** Missing catalog entries remain removable favorites, never silently discarded. */
export function resolveFavorites(favorites: Favorite[], definitions: readonly ComponentDefinition[]) {
  return favorites.map(favorite => ({ ...favorite, available: definitions.some(def => def.id === favorite.componentId && def.variants.some(variant => variant.id === favorite.variantId)) }));
}
