import { describe, it, expect, vi, afterEach } from 'vitest';
import { applyInitialTheme, toggleTheme } from './theme';

const mockPrefersDark = (prefersDark) => {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: prefersDark }));
};

const isDark = () => document.documentElement.classList.contains('dark');

describe('theme', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('uses the saved theme over the system preference', () => {
    mockPrefersDark(false);
    localStorage.setItem('theme', 'dark');
    applyInitialTheme();
    expect(isDark()).toBe(true);

    mockPrefersDark(true);
    localStorage.setItem('theme', 'light');
    applyInitialTheme();
    expect(isDark()).toBe(false);
  });

  it('falls back to the system preference when nothing is saved', () => {
    mockPrefersDark(true);
    applyInitialTheme();
    expect(isDark()).toBe(true);

    mockPrefersDark(false);
    applyInitialTheme();
    expect(isDark()).toBe(false);
  });

  it('toggles the dark class and saves the choice', () => {
    toggleTheme();
    expect(isDark()).toBe(true);
    expect(localStorage.getItem('theme')).toBe('dark');

    toggleTheme();
    expect(isDark()).toBe(false);
    expect(localStorage.getItem('theme')).toBe('light');
  });
});
