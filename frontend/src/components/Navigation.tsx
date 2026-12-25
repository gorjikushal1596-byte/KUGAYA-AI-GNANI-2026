import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';

export const Navigation: React.FC = () => {
  const [voiceActive, setVoiceActive] = useState(false);

  useEffect(() => {
    const onState = (e: Event) => {
      const detail = (e as CustomEvent<{ active: boolean }>).detail;
      setVoiceActive(Boolean(detail?.active));
    };
    window.addEventListener('kugaya:voice-state', onState);
    return () => window.removeEventListener('kugaya:voice-state', onState);
  }, []);

  const handleVoiceNavClick = () => {
    window.dispatchEvent(new CustomEvent('kugaya:voice-trigger'));
  };

  const navItems = [
    { to: '/', label: 'Home', icon: 'home' },
    { to: '/tutor', label: 'AI Tutor', icon: 'auto_awesome' },
    { to: '/', label: 'Voice', icon: 'mic', highlight: true },
    { to: '/saved', label: 'Saved', icon: 'bookmark' },
    { to: '/profile', label: 'Profile', icon: 'account_circle' },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 md:bottom-4 md:left-1/2 md:-translate-x-1/2 md:right-auto md:w-full md:max-w-lg md:rounded-3xl z-50 transition-all duration-200"
      style={{ backgroundColor: 'var(--neu-bg)', boxShadow: '0 -4px 18px rgba(0,0,0,0.08)' }}
    >
      <div className="max-w-md mx-auto h-16 px-4 flex items-center justify-around">
        {navItems.map((item) => {
          if (item.highlight) {
            return (
              <button
                key="voice-nav"
                type="button"
                onClick={handleVoiceNavClick}
                aria-label={voiceActive ? 'Stop voice assistant' : 'Start voice assistant'}
                className="relative -top-4 flex flex-col items-center group transition-transform active:scale-95 bg-transparent border-none p-0 cursor-pointer"
              >
                <div
                  className={`neu-surface w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                    voiceActive ? 'animate-pulse ring-2 ring-sky-400' : ''
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform ${
                      voiceActive ? 'scale-110' : ''
                    }`}
                    style={{
                      background: 'linear-gradient(135deg, var(--neu-accent), var(--neu-accent-2))',
                    }}
                  >
                    <span className="material-symbols-outlined text-[24px] fill-1 text-white">
                      {item.icon}
                    </span>
                  </div>
                </div>
                <span
                  className="text-xs mt-1 tracking-wide"
                  style={{
                    fontFamily: "'Vegan Style', 'Pacifico', cursive",
                    fontWeight: 400,
                    color: voiceActive ? 'var(--neu-accent)' : 'var(--neu-muted)',
                  }}
                >
                  {voiceActive ? 'Listening…' : item.label}
                </span>
              </button>
            );
          }

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all active:scale-95"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`material-symbols-outlined text-2xl transition-transform ${
                      isActive ? 'fill-1 scale-110' : ''
                    }`}
                    style={{ color: isActive ? 'var(--neu-accent)' : 'var(--neu-muted)' }}
                  >
                    {item.icon}
                  </span>
                  <span
                    className="text-xs tracking-wide mt-0.5"
                    style={{
                      fontFamily: "'Vegan Style', 'Pacifico', cursive",
                      fontWeight: 400,
                      color: isActive ? 'var(--neu-accent)' : 'var(--neu-muted)',
                    }}
                  >
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
