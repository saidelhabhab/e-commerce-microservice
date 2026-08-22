import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ReviewDTO } from '../../models/review.model';
import { StarRatingComponent } from '../../../../shared/components/star-rating/star-rating.component';

@Component({
  selector: 'app-review-card',
  standalone: true,
  imports: [CommonModule, StarRatingComponent],
  template: `
    <div class="rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div class="flex items-start gap-3">
        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-tint text-sm font-bold text-primary-dark">
          {{ initials }}
        </span>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm font-semibold text-ink">{{ review.customerName }}</span>
            @if (review.verifiedPurchase) {
              <span class="inline-flex items-center gap-1 rounded-full bg-success-tint px-2 py-0.5 text-[11px] font-medium text-success">
                <svg viewBox="0 0 20 20" class="h-3 w-3 fill-current"><path d="M8 12.5l-2.5-2.5-1 1L8 14.5l7-7-1-1z"/></svg>
                Verified purchase
              </span>
            }
          </div>

          <app-star-rating [average]="review.rating" [count]="null" [showValue]="false" [size]="3.5" class="mt-1 block"></app-star-rating>

          <h4 class="mt-1.5 text-sm font-semibold text-ink">{{ review.title }}</h4>
          <p class="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink-muted">{{ review.comment }}</p>
          <p class="mt-2 text-xs text-ink-faint">
            {{ review.createdAt | date: 'mediumDate' }}
            @if (review.updatedAt !== review.createdAt) { (edited) }
          </p>
        </div>

        @if (isOwner) {
          <div class="flex shrink-0 gap-1">
            <button type="button" (click)="edit.emit(review)" aria-label="Edit review"
                    class="rounded p-1.5 text-ink-faint hover:bg-bg hover:text-primary">
              <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-2"><path d="M11 4H4v16h16v-7"/><path d="M17.5 3.5a2.1 2.1 0 013 3L10 17l-4 1 1-4z"/></svg>
            </button>
            <button type="button" (click)="delete.emit(review.id)" aria-label="Delete review"
                    class="rounded p-1.5 text-ink-faint hover:bg-danger-tint hover:text-danger">
              <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-2"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>
            </button>
          </div>
        }
      </div>
    </div>
  `,
})
export class ReviewCardComponent {
  @Input({ required: true }) review!: ReviewDTO;
  @Input() isOwner = false;
  @Output() edit = new EventEmitter<ReviewDTO>();
  @Output() delete = new EventEmitter<string>();

  get initials(): string {
    const parts = this.review.customerName.trim().split(/\s+/);
    return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
  }
}
