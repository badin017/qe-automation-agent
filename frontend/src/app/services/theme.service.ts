import { Injectable, signal, computed } from '@angular/core';

export type Theme = 'dark' | 'light';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private static readonly STORAGE_KEY = 'qe-ai-tool-theme';
  private static readonly DEFAULT_THEME: Theme = 'dark';

  private readonly currentTheme = signal<Theme>(ThemeService.DEFAULT_THEME);

  /** Reactive read-only signal for the current theme */
  readonly theme = this.currentTheme.asReadonly();

  /** Computed convenience flag */
  readonly isDark = computed(() => this.currentTheme() === 'dark');

  /**
   * Call once at application startup (e.g. AppComponent.ngOnInit)
   * to apply the persisted preference or the system default.
   */
  initializeTheme(): void {
    const stored = localStorage.getItem(ThemeService.STORAGE_KEY) as Theme | null;

    if (stored && (stored === 'dark' || stored === 'light')) {
      this.applyTheme(stored);
    } else {
      // Respect OS-level preference when no stored value exists
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      this.applyTheme(prefersDark ? 'dark' : 'light');
    }
  }

  /** Toggle between dark and light themes */
  toggleTheme(): void {
    const next: Theme = this.currentTheme() === 'dark' ? 'light' : 'dark';
    this.applyTheme(next);
  }

  /** Set a specific theme */
  setTheme(theme: Theme): void {
    this.applyTheme(theme);
  }

  /** Get the current theme value synchronously */
  getTheme(): Theme {
    return this.currentTheme();
  }

  // ---- internal ----

  private applyTheme(theme: Theme): void {
    this.currentTheme.set(theme);
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(ThemeService.STORAGE_KEY, theme);
  }
}
