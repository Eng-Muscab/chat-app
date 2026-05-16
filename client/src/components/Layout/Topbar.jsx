import { useNavigate } from 'react-router-dom';
import { useThemeStore } from '../../context/themeStore';
import { useSettingsStore } from '../../context/settingsStore';

function Switch({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-10 h-6 rounded-full transition-colors ${checked ? 'bg-brand-500' : 'bg-gray-700'}`}
      aria-pressed={checked}
    >
      <span
        className={`block w-5 h-5 bg-white rounded-full translate-y-0.5 transition-transform ${checked ? 'translate-x-4' : 'translate-x-0.5'}`}
      />
    </button>
  );
}

export default function Topbar() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useThemeStore();
  const { soundsEnabled, setSoundsEnabled, notificationsEnabled, setNotificationsEnabled } = useSettingsStore();

  return (
    <header className="h-14 flex items-center justify-between px-4 border-b border-gray-800/60 bg-gray-950/80 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-brand-500/15 flex items-center justify-center border border-brand-500/20">
          <svg className="w-4 h-4 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-white">ChatFlow</p>
          <p className="text-[11px] text-gray-500">Chats</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2 text-xs text-gray-400">
          <span>Sounds</span>
          <Switch checked={soundsEnabled} onChange={setSoundsEnabled} />
        </div>
        <div className="hidden md:flex items-center gap-2 text-xs text-gray-400">
          <span>Notify</span>
          <Switch
            checked={notificationsEnabled}
            onChange={async (v) => {
              if (v && 'Notification' in window) {
                const perm = await Notification.requestPermission();
                if (perm !== 'granted') return;
              }
              setNotificationsEnabled(v);
            }}
          />
        </div>

        <button onClick={toggleTheme} className="btn-ghost p-2" title={`Theme: ${theme}`}>
          {theme === 'light' ? (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.364-6.364l-1.414 1.414M7.05 16.95l-1.414 1.414m12.728 0l-1.414-1.414M7.05 7.05 5.636 5.636M12 8a4 4 0 100 8 4 4 0 000-8z" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z" />
            </svg>
          )}
        </button>

        <button onClick={() => navigate('/profile')} className="btn-ghost px-3 py-2 text-sm">
          Profile
        </button>
      </div>
    </header>
  );
}
