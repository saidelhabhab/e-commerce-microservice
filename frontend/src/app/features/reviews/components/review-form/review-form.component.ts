import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReviewDTO, ReviewRequest } from '../../models/review.model';

@Component({
  selector: 'app-review-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <h3 class="text-sm font-semibold text-ink">{{ existingReview ? 'Edit your review' : 'Write a review' }}</h3>

      <div class="mt-3 flex gap-1" role="radiogroup" aria-label="Rating">
        @for (star of [1, 2, 3, 4, 5]; track star) {
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="rating === star"
            (click)="rating = star"
            (mouseenter)="hoverRating.set(star)"
            (mouseleave)="hoverRating.set(0)"
            class="p-0.5 transition-transform hover:scale-110"
          >
            <svg viewBox="0 0 20 20" class="h-7 w-7 stroke-accent stroke-[1.5]"
                 [class.fill-accent]="star <= (hoverRating() || rating)" [class.fill-none]="star > (hoverRating() || rating)">
              <path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7z"/>
            </svg>
          </button>
        }
      </div>

      <input
        type="text"
        [(ngModel)]="title"
        maxlength="150"
        placeholder="Give your review a title"
        class="mt-3 w-full rounded-lg border border-border bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-primary focus:outline-none"
      />

      <textarea
        [(ngModel)]="comment"
        maxlength="2000"
        rows="4"
        placeholder="What did you like or dislike? How did you use it?"
        class="mt-2 w-full resize-none rounded-lg border border-border bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-primary focus:outline-none"
      ></textarea>

      @if (error()) {
        <p class="mt-2 text-sm text-danger">{{ error() }}</p>
      }

      <div class="mt-3 flex items-center gap-2">
        <button
          type="button"
          [disabled]="!isValid() || submitting()"
          (click)="onSubmit()"
          class="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {{ submitting() ? 'Submitting…' : existingReview ? 'Update review' : 'Submit review' }}
        </button>
        @if (existingReview) {
          <button type="button" (click)="onCancel()" class="text-sm font-medium text-ink-muted hover:text-ink">
            Cancel
          </button>
        }
      </div>
    </div>
  `,
})
export class ReviewFormComponent implements OnChanges {
  @Input() productId!: string;
  @Input() existingReview: ReviewDTO | null = null;
  @Output() submitted = new EventEmitter<{ req: ReviewRequest; done: (ok: boolean) => void }>();
  @Output() cancel = new EventEmitter<void>();

  rating = 0;
  title = '';
  comment = '';
  readonly hoverRating = signal(0);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['existingReview']) {
      this.rating = this.existingReview?.rating ?? 0;
      this.title = this.existingReview?.title ?? '';
      this.comment = this.existingReview?.comment ?? '';
    }
  }

  isValid(): boolean {
    return this.rating >= 1 && this.rating <= 5 && this.title.trim().length > 0 && this.comment.trim().length > 0;
  }

  onCancel(): void {
    this.rating = this.existingReview?.rating ?? 0;
    this.title = this.existingReview?.title ?? '';
    this.comment = this.existingReview?.comment ?? '';
    this.error.set(null);
    this.cancel.emit();
  }

  onSubmit(): void {
    if (!this.isValid()) return;
    this.error.set(null);
    this.submitting.set(true);

    const req: ReviewRequest = {
      productId: this.productId,
      rating: this.rating,
      title: this.title.trim(),
      comment: this.comment.trim(),
    };

    this.submitted.emit({
      req,
      done: (ok) => {
        this.submitting.set(false);
        if (!ok) {
          this.error.set("Couldn't save your review. Please try again.");
        }
      },
    });
  }
}
