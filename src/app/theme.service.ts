import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type ErpTheme = 'dark' | 'light';
const STORAGE_KEY = 'se_theme_mode';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly platformId = inject(PLATFORM_ID);
  readonly theme = signal<ErpTheme>('dark');

  constructor() {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        this.apply(saved);
      } else {
        this.apply('dark');
      }
    } catch {
      this.apply('dark');
    }
  }

  toggle() {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  setTheme(mode: ErpTheme) {
    this.theme.set(mode);
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch { /* ignore storage restrictions */ }
    this.apply(mode);
  }

  private apply(mode: ErpTheme) {
    this.theme.set(mode);
    const root = document.documentElement;
    if (mode === 'light') {
      root.classList.remove('dark');
      root.classList.add('se-light');
    } else {
      root.classList.remove('se-light');
      root.classList.add('dark');
    }
  }
}
