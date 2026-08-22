import { Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { I18nService } from './core/services/i18n.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class AppComponent {
  // Keeps <html lang> / <html dir> in sync with the selected language for
  // the whole app's lifetime — this is what makes Arabic actually render
  // right-to-left (dir="rtl") everywhere, not just inside components that
  // happen to check it themselves, and what changing language updates
  // immediately without a manual page reload.
  private readonly i18n = inject(I18nService);

  constructor() {
    effect(() => {
      const lang = this.i18n.lang();
      const dir = this.i18n.dir();
      document.documentElement.setAttribute('lang', lang);
      document.documentElement.setAttribute('dir', dir);
    });
  }
}
