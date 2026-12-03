import { createContext } from 'react';
import type { DesignPage } from '../document/types';
export const PreviewRuntime = createContext<{
  active: boolean;
  reducedMotion: boolean;
  navigation?: { pages: readonly DesignPage[]; pageId: string; onNavigate?: (pageId: string) => void };
}>({ active: false, reducedMotion: true });
