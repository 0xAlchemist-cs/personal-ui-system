import { createContext } from 'react';
export const PreviewThemeContext = createContext<{ theme: 'light' | 'dark'; setTheme: (theme: 'light' | 'dark') => void } | null>(null);
