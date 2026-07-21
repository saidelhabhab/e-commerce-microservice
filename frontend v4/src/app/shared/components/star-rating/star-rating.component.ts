import { CommonModule } from '@angular/common';
import { Component, Input, computed } from '@angular/core';

@Component({
  selector: 'app-star-rating',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="inline-flex items-center gap-1" [attr.aria-label]="ariaLabel()">
      <span class="flex text-accent" aria-hidden="true">
        @for (i of [0,1,2,3,4]; track i) {
          <svg viewBox="0 0 20 20" [attr.width]="size * 4" [attr.height]="size * 4"
               [class.fill-current]="i < fullStars()" [class.fill-none]="i >= fullStars()"
               class="stroke-accent stroke-[1.5]">
            <path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7z"/>
          </svg>
        }
      </span>
      @if (showValue && average != null) {
        <span class="text-xs font-semibold text-ink">{{ average.toFixed(1) }}</span>
      }
      @if (showCount && count != null) {
        <span class="text-xs text-ink-faint">({{ count }})</span>
      }
    </span>
  `,
})
export class StarRatingComponent {
  @Input() average: number | null | undefined = 0;
  @Input() count: number | null | undefined = 0;
  @Input() size = 4;
  @Input() showValue = true;
  @Input() showCount = true;

  readonly fullStars = computed(() => Math.round(this.average ?? 0));

  readonly ariaLabel = computed(() =>
    `Rated ${(this.average ?? 0).toFixed(1)} out of 5${this.count ? ` from ${this.count} reviews` : ''}`,
  );
}
