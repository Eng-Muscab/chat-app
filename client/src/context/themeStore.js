import { create } from 'zustand';

const STORAGE_KEY = 'theme';

function applyTheme(theme) {
  const root = document.documentElement;
  root.classList.toggle('theme-light', theme === 'light');
  root.classList.toggle('theme-dark', theme === 'dark');
}

export const useThemeStore = create((set, get) => ({
  theme: localStorage.getItem(STORAGE_KEY) || 'dark',

  initTheme: () => {
    const theme = get().theme;
    applyTheme(theme);
  },

  setTheme: (theme) => {
    localStorage.setItem(STORAGE_KEY, theme);
    applyTheme(theme);
    set({ theme });
  },

  toggleTheme: () => {
    const next = get().theme === 'light' ? 'dark' : 'light';
    get().setTheme(next);
  },
}));

