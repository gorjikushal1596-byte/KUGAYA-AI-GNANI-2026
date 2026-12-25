import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from '../components/Header';
import { Navigation } from '../components/Navigation';
import { GradientWave } from '../components/ui/gradient-wave';

const LIGHT_WAVE_COLORS = ['#38bdf8', '#ffffff', '#38bdf8', '#ffffff', '#38bdf8', '#ffffff'];
const DARK_WAVE_COLORS = ['#0f172a', '#1e293b', '#083344', '#1e1b4b', '#0f172a', '#172554'];
const WARM_WAVE_COLORS = ['#1c1917', '#292524', '#451a03', '#2d1b12', '#1c1917', '#3b2416'];

export const MainLayout: React.FC = () => {
  const [theme, setTheme] = useState<'dark' | 'light' | 'warm'>(() => {
    const saved = localStorage.getItem('kugaya-theme');
    return saved === 'light' || saved === 'warm' ? saved : 'dark';
  });

  useEffect(() => {
    const observer = new MutationObserver(() => {
      const attr = document.documentElement.getAttribute('data-theme');
      setTheme(attr === 'light' || attr === 'warm' ? attr : 'dark');
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  const isLight = theme === 'light';
  const waveColors = theme === 'warm' ? WARM_WAVE_COLORS : isLight ? LIGHT_WAVE_COLORS : DARK_WAVE_COLORS;

  return (
    <div
      className="min-h-[100dvh] flex flex-col relative overflow-x-hidden transition-colors duration-200"
      style={{ backgroundColor: 'var(--neu-bg)', color: 'var(--neu-text)' }}
    >
      {/* Theme-Aware WebGL Gradient Wave Background */}
      <GradientWave
        key={theme}
        colors={waveColors}
        className={`fixed inset-0 pointer-events-none ${isLight ? 'opacity-20' : 'opacity-30'}`}
      />

      {/* Persistent Top Header */}
      <Header />

      {/* Main Content Area (mobile-first, scales cleanly for tablet & desktop) */}
      <main className="relative z-10 flex-1 w-full max-w-2xl md:max-w-3xl lg:max-w-4xl mx-auto pt-20 pb-28 md:pb-32 px-4 sm:px-6 md:px-8 flex flex-col">
        <Outlet />
      </main>

      {/* Persistent Bottom Tab Bar */}
      <Navigation />
    </div>
  );
};
