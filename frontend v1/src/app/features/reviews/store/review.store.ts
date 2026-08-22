import { Injectable, computed, signal } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { ReviewService } from '../services/review.service';
import { ReviewDTO, ReviewEligibility, ReviewRequest } from '../models/review.model';

const PAGE_SIZE = 10;

/**
 * Signal-based store, same shape as NotificationStore — but note this one
 * is 'providedIn: root' purely for DI convenience while only ever being
 * used by one ProductDetailComponent instance at a time. It holds state
 * for whichever productId was last loaded via load(); it is NOT safe to
 * have two product-detail views open (e.g. two tabs sharing one Angular
 * app instance) relying on independent state simultaneously. Fine for
 * this app's routing, but worth knowing if reused elsewhere.
 */
@Injectable({ providedIn: 'root' })
export class ReviewStore {
  readonly productId = signal<string | null>(null);
  readonly reviews = signal<ReviewDTO[]>([]);
  readonly averageRating = signal<number | null>(null);
  readonly totalReviews = signal(0);
  readonly ratingDistribution = signal<Record<number, number>>({});
  readonly currentPage = signal(0);
  readonly hasMore = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly eligibility = signal<ReviewEligibility | null>(null);
  readonly eligibilityLoading = signal(false);

  /** Star counts as percentages of totalReviews, for the progress bars — 5 first. */
  readonly distributionBars = computed(() => {
    const total = this.totalReviews();
    const dist = this.ratingDistribution();
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: dist[star] ?? 0,
      percent: total > 0 ? Math.round(((dist[star] ?? 0) / total) * 100) : 0,
    }));
  });

  constructor(private reviewService: ReviewService, private auth: AuthService) {}

  load(productId: string): void {
    this.productId.set(productId);
    this.currentPage.set(0);
    this.loading.set(true);
    this.error.set(null);

    this.reviewService.getForProduct(productId, 0, PAGE_SIZE).subscribe({
      next: (agg) => {
        this.reviews.set(agg.reviews.content);
        this.averageRating.set(agg.averageRating);
        this.totalReviews.set(agg.totalReviews);
        this.ratingDistribution.set(agg.ratingDistribution);
        this.hasMore.set(agg.reviews.hasMore);
        this.loading.set(false);
      },
      error: () => {
        this.error.set("Couldn't load reviews.");
        this.loading.set(false);
      },
    });

    if (this.auth.isLoggedIn()) {
      this.eligibilityLoading.set(true);
      this.reviewService.getEligibility(productId).subscribe({
        next: (e) => { this.eligibility.set(e); this.eligibilityLoading.set(false); },
        error: () => this.eligibilityLoading.set(false),
      });
    } else {
      this.eligibility.set(null);
    }
  }

  loadMore(): void {
    const productId = this.productId();
    if (!productId || this.loading() || !this.hasMore()) return;

    const nextPage = this.currentPage() + 1;
    this.loading.set(true);

    this.reviewService.getForProduct(productId, nextPage, PAGE_SIZE).subscribe({
      next: (agg) => {
        this.reviews.update((list) => [...list, ...agg.reviews.content]);
        this.currentPage.set(nextPage);
        this.hasMore.set(agg.reviews.hasMore);
        this.loading.set(false);
      },
      error: () => {
        this.error.set("Couldn't load more reviews.");
        this.loading.set(false);
      },
    });
  }

  /** Create, or update if this customer already has a review — mirrors the backend's own upsert behavior. */
  submit(req: ReviewRequest, onDone: (ok: boolean) => void): void {
    const existing = this.eligibility()?.existingReview;
    const call = existing ? this.reviewService.update(existing.id, req) : this.reviewService.create(req);

    call.subscribe({
      next: () => {
        const productId = this.productId();
        if (productId) this.load(productId); // simplest correct way to re-sync aggregate + list + eligibility
        onDone(true);
      },
      error: () => onDone(false),
    });
  }

  delete(reviewId: string, onDone: (ok: boolean) => void): void {
    this.reviewService.delete(reviewId).subscribe({
      next: () => {
        const productId = this.productId();
        if (productId) this.load(productId);
        onDone(true);
      },
      error: () => onDone(false),
    });
  }
}
