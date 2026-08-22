import { CommonModule } from '@angular/common';
import { Component, Input, computed, signal } from '@angular/core';

export interface ChartPoint {
  label: string;
  value: number;
}

@Component({
  selector: 'app-mini-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="chart-wrap">
      <svg [attr.viewBox]="'0 0 ' + width + ' ' + height" preserveAspectRatio="none" class="chart-svg">
        @for (bar of bars(); track bar.label) {
          <rect
            [attr.x]="bar.x" [attr.y]="bar.y" [attr.width]="barWidth" [attr.height]="bar.h"
            [attr.rx]="3"
            [class.hovered]="hovered() === bar.label"
            (mouseenter)="hovered.set(bar.label)" (mouseleave)="hovered.set(null)"
          ></rect>
        }
      </svg>
      <div class="labels">
        @for (bar of bars(); track bar.label; let i = $index) {
          @if (showLabel(i)) {
            <span class="label" [style.left.%]="((i + 0.5) / points.length) * 100">{{ bar.label }}</span>
          }
        }
      </div>
      @if (hovered()) {
        <div class="tooltip">{{ hovered() }}: <strong>{{ hoveredValue() }}</strong></div>
      }
    </div>
  `,
  styles: [`
    .chart-wrap { position: relative; }
    .chart-svg { width: 100%; height: 160px; display: block; }
    rect { fill: var(--color-primary); opacity: 0.85; transition: opacity .1s; }
    rect.hovered { opacity: 1; fill: var(--color-accent); }
    .labels { position: relative; height: 18px; margin-top: 4px; }
    .label {
      position: absolute; transform: translateX(-50%); font-size: 10px; color: var(--color-admin-ink-faint, var(--color-ink-faint));
      font-family: var(--font-mono); white-space: nowrap;
    }
    .tooltip {
      position: absolute; top: -4px; right: 0; background: var(--color-admin-ink, var(--color-ink)); color: var(--color-admin-bg, #fff); font-size: 12px;
      padding: 4px 8px; border-radius: var(--radius-sm); font-family: var(--font-mono);
    }
  `],
})
export class MiniChartComponent {
  @Input() points: ChartPoint[] = [];
  @Input() height = 160;

  readonly width = 400;
  readonly hovered = signal<string | null>(null);

  get barWidth(): number {
    if (this.points.length === 0) return 0;
    return (this.width / this.points.length) * 0.6;
  }

  readonly bars = computed(() => {
    const max = Math.max(...this.points.map((p) => p.value), 1);
    const n = this.points.length || 1;
    const slot = this.width / n;

    return this.points.map((p, i) => {
      const h = max === 0 ? 0 : (p.value / max) * (this.height - 8);
      return {
        label: p.label,
        x: i * slot + (slot - this.barWidth) / 2,
        y: this.height - h,
        h: Math.max(h, 1),
      };
    });
  });

  hoveredValue(): number {
    return this.points.find((p) => p.label === this.hovered())?.value ?? 0;
  }

  showLabel(index: number): boolean {
    // Avoid crowding: show at most ~7 labels regardless of series length.
    const step = Math.ceil(this.points.length / 7);
    return index % step === 0;
  }
}
