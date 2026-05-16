import { create } from 'zustand';

const KEY = 'settings';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

export const useSettingsStore = create((set, get) => ({
  soundsEnabled: load().soundsEnabled ?? true,
  soundVolume: load().soundVolume ?? 0.6,
  notificationsEnabled: load().notificationsEnabled ?? false,

  setSoundsEnabled: (enabled) => {
    const next = { ...load(), soundsEnabled: !!enabled };
    localStorage.setItem(KEY, JSON.stringify(next));
    set({ soundsEnabled: !!enabled });
  },

  setSoundVolume: (volume) => {
    const v = Math.max(0, Math.min(1, Number(volume) || 0));
    const next = { ...load(), soundVolume: v };
    localStorage.setItem(KEY, JSON.stringify(next));
    set({ soundVolume: v });
  },

  setNotificationsEnabled: (enabled) => {
    const next = { ...load(), notificationsEnabled: !!enabled };
    localStorage.setItem(KEY, JSON.stringify(next));
    set({ notificationsEnabled: !!enabled });
  },
}));
