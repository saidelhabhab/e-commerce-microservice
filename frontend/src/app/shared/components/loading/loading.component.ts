import { Component, Input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { I18nService } from '../../../core/services/i18n.service';

@Component({
  selector: 'app-loading',
  standalone: true,
  imports: [MatProgressSpinnerModule],
  template: `
    <div class="loading-wrap">
      <mat-spinner diameter="36"></mat-spinner>
      <span>{{ label ?? i18n.t('common.loading') }}</span>
    </div>
  `,
  styles: [`
    .loading-wrap {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 48px; color: var(--color-admin-ink-muted, var(--color-ink-muted)); font-size: 14px;
    }
  `],
})
export class LoadingComponent {
  // Callers passing a custom label (e.g. "Loading addresses…") still get
  // exactly that text — only the shared default falls back through
  // I18nService. Set to a fixed default before, this made every custom
  // label optional-but-always-truthy, so switching to `label ?? ...` here
  // preserves that: undefined only when a caller genuinely passes nothing.
  @Input() label?: string;

  constructor(public i18n: I18nService) {}
}
