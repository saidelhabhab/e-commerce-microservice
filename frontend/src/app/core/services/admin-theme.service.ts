import { Injectable, signal } from '@angular/core';

export type AdminThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'signal-store:admin-theme';

/**
 * Admin-only theme — deliberately separate from the storefront's
 * ThemeService (which toggles `html.dark` globally). This one is applied
 * as a `data-theme` attribute scoped to `.admin-shell` (AdminLayoutComponent's
 * root element) by that component, so it can never leak into — or be
 * affected by — the public storefront's own light/dark toggle.
 */
@Injectable({ providedIn: 'root' })
export class AdminThemeService {
  readonly mode = signal<AdminThemeMode>(this.readInitialMode());

  toggle(): void {
    this.set(this.mode() === 'dark' ? 'light' : 'dark');
  }

  set(mode: AdminThemeMode): void {
    this.mode.set(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Storage can be unavailable (private browsing) — just won't persist.
    }
  }

  private readInitialMode(): AdminThemeMode {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'light' || stored === 'dark') return stored;
    } catch {
      // ignore
    }
    // No stored preference yet: default to dark, matching the admin
    // sidebar's existing always-dark look, so this feature shipping
    // doesn't change anything visually until someone opts into light.
    return 'dark';
  }
}
