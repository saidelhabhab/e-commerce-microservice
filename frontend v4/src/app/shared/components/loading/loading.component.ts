import { Component, Input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-loading',
  standalone: true,
  imports: [MatProgressSpinnerModule],
  template: `
    <div class="loading-wrap">
      <mat-spinner diameter="36"></mat-spinner>
      @if (label) { <span>{{ label }}</span> }
    </div>
  `,
  styles: [`
    .loading-wrap {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 48px; color: var(--color-ink-muted); font-size: 14px;
    }
  `],
})
export class LoadingComponent {
  @Input() label = 'Loading…';
}
