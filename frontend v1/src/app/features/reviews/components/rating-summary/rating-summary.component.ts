import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { StarRatingComponent } from '../../../../shared/components/star-rating/star-rating.component';

interface DistributionBar {
  star: number;
  count: number;
  percent: number;
}

@Component({
  selector: 'app-rating-summary',
  standalone: true,
  imports: [CommonModule, StarRatingComponent],
  template: `
    <div class="flex flex-col gap-6 sm:flex-row sm:items-center">
      <div class="flex shrink-0 flex-col items-center gap-1 sm:items-start">
        <span class="font-display text-4xl font-bold text-ink">{{ (average ?? 0) | number: '1.1-1' }}</span>
        <app-star-rating [average]="average" [count]="null" [showValue]="false" [size]="5"></app-star-rating>
        <span class="text-sm text-ink-muted">{{ total }} {{ total === 1 ? 'review' : 'reviews' }}</span>
      </div>

      <div class="flex flex-1 flex-col gap-1.5">
        @for (bar of bars; track bar.star) {
          <div class="flex items-center gap-2 text-sm">
            <span class="w-10 shrink-0 text-ink-muted">{{ bar.star }} star</span>
            <div class="h-2 flex-1 overflow-hidden rounded-full bg-bg">
              <div class="h-full rounded-full bg-accent transition-all duration-500" [style.width.%]="bar.percent"></div>
            </div>
            <span class="w-8 shrink-0 text-right text-ink-faint">{{ bar.count }}</span>
          </div>
        }
      </div>
    </div>
  `,
})
export class RatingSummaryComponent {
  @Input() average: number | null = 0;
  @Input() total = 0;
  @Input() bars: DistributionBar[] = [];
}
