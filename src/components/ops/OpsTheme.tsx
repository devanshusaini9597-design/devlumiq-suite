'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';

export type OpsTheme = 'light' | 'dark';

const STORAGE_KEY = 'platform-ops-theme';

type ThemeCtx = {
  theme: OpsTheme;
  setTheme: (t: OpsTheme) => void;
  toggle: () => void;
};

const Ctx = createContext<ThemeCtx | null>(null);

export function useOpsTheme() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useOpsTheme requires OpsThemeProvider');
  return ctx;
}

export function OpsThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<OpsTheme>('light');

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as OpsTheme | null;
    if (saved === 'light' || saved === 'dark') setThemeState(saved);
  }, []);

  const setTheme = (t: OpsTheme) => {
    setThemeState(t);
    localStorage.setItem(STORAGE_KEY, t);
  };

  const toggle = () => setTheme(theme === 'light' ? 'dark' : 'light');

  return (
    <Ctx.Provider value={{ theme, setTheme, toggle }}>
      <div data-ops-theme={theme} className="ops-shell">
        {children}
      </div>
    </Ctx.Provider>
  );
}

export function OpsThemeToggle() {
  const { theme, toggle } = useOpsTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      className="ops-icon-btn"
      aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
      title={theme === 'light' ? 'Dark theme' : 'Light theme'}
    >
      {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
    </button>
  );
}
