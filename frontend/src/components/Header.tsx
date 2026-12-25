import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';

type ThemeMode = 'dark' | 'warm' | 'light';
const THEME_CYCLE: ThemeMode[] = ['dark', 'warm', 'light'];
const THEME_ICON: Record<ThemeMode, string> = {
  dark: 'dark_mode',
  warm: 'bedtime',
  light: 'light_mode',
};
const THEME_LABEL: Record<ThemeMode, string> = {
  dark: 'Dark Mode',
  warm: 'Warm Night Mode',
  light: 'Light Mode',
};

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('kugaya-theme');
    return saved === 'light' || saved === 'warm' ? saved : 'dark';
  });

  const cycleTheme = () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(theme) + 1) % THEME_CYCLE.length];
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('kugaya-theme', next);
  };

  return (
    <header
      className="fixed top-0 w-full z-50 transition-colors duration-200"
      style={{ backgroundColor: 'var(--neu-bg)', boxShadow: '0 4px 14px rgba(0,0,0,0.08)' }}
    >
      <div className="h-16 px-4 md:px-8 max-w-6xl mx-auto flex items-center justify-between gap-3">
        {/* Brand Mark, Title & Streak Pill (Left Corner) */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="flex items-center gap-2.5 cursor-pointer bg-transparent border-none p-0"
            onClick={() => navigate('/')}
            aria-label="KUGAYA Home"
          >
            <div className="neu-surface-sm w-10 h-10 rounded-xl flex items-center justify-center">
              <span
                className="material-symbols-outlined text-[22px] fill-1"
                style={{ color: 'var(--neu-accent)' }}
              >
                neurology
              </span>
            </div>
            <span
              className="text-xl tracking-wider"
              style={{
                fontFamily: "'Vegan Style', 'Pacifico', cursive",
                fontWeight: 400,
                color: 'var(--neu-text)',
              }}
            >
              Kugaya
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/profile')}
            aria-label={`View streak and profile (${user.streak_days} days)`}
            title="View streak & learning stats"
            className="neu-btn flex items-center gap-1 px-2.5 py-1 rounded-full cursor-pointer"
            style={{ color: 'var(--neu-amber)' }}
          >
            <span className="material-symbols-outlined text-[16px] fill-1">local_fire_department</span>
            <span className="text-xs font-bold">{user.streak_days}d</span>
          </button>
        </div>

        {/* Right Side: Theme Toggle + Profile Button */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={cycleTheme}
            className="neu-btn w-10 h-10 rounded-full flex items-center justify-center cursor-pointer"
            title={`Theme: ${THEME_LABEL[theme]} (click to switch)`}
            aria-label={`Switch theme, current: ${THEME_LABEL[theme]}`}
          >
            <span
              className="material-symbols-outlined text-[20px]"
              style={{ color: 'var(--neu-accent)' }}
            >
              {THEME_ICON[theme]}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="neu-btn w-10 h-10 rounded-full flex items-center justify-center cursor-pointer"
            title="Profile & Settings"
            aria-label="Profile & Settings"
          >
            <span
              className="material-symbols-outlined text-[22px] fill-1"
              style={{ color: 'var(--neu-accent)' }}
            >
              person
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
