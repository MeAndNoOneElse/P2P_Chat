import { Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark' | 'green';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  currentTheme = signal<Theme>('light');

  constructor() {
    const saved = localStorage.getItem('um-theme') as Theme | null;
    this.apply(saved || 'light');
  }

  setTheme(theme: Theme): void {
    this.apply(theme);
    localStorage.setItem('um-theme', theme);
  }

  private apply(theme: Theme): void {
    document.documentElement.setAttribute('data-theme', theme);
    this.currentTheme.set(theme);
  }
}

