import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { ProductService } from '../../../core/services/product.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { ProductResponseDTO, ProductVariantDTO } from '../../../core/models/product.model';
import { StarRatingComponent } from '../../../shared/components/star-rating/star-rating.component';
import { ReviewStore } from '../../reviews/store/review.store';
import { RatingSummaryComponent } from '../../reviews/components/rating-summary/rating-summary.component';
import { ReviewCardComponent } from '../../reviews/components/review-card/review-card.component';
import { ReviewFormComponent } from '../../reviews/components/review-form/review-form.component';
import { ReviewDTO, ReviewRequest } from '../../reviews/models/review.model';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [
    CommonModule, RouterLink, MatButtonModule, MatIconModule, LoadingComponent,
    StarRatingComponent, RatingSummaryComponent, ReviewCardComponent, ReviewFormComponent, TranslatePipe,
  ],
  template: `
    @if (loading()) {

      <app-loading [label]="'common.loading' | translate"></app-loading>

    } @else {

      @if (product(); as p) {

        <a routerLink="/products" class="back">
          <mat-icon>arrow_back</mat-icon>
          Back to products
        </a>

        <div class="layout">

          <div class="gallery">

            @if (p.imageUrl) {
              <img [src]="p.imageUrl" [alt]="p.name">
            } @else {
              <div class="placeholder">
                <mat-icon>image</mat-icon>
              </div>
            }

          </div>

          <div class="info">

            <span class="spec-chip">
              {{ p.category }}
            </span>

            @if (p.brand) {
              <span class="brand">
                {{ p.brand }}
              </span>
            }

            <h1>{{ p.name }}</h1>

            @if ((p.ratingCount ?? 0) > 0) {
              <a href="#reviews" class="mb-2 inline-block">
                <app-star-rating [average]="p.averageRating" [count]="p.ratingCount" [size]="4"></app-star-rating>
              </a>
            }

            <div class="price-row">

              <span class="mono price">
                {{ selectedPrice() | number:'1.2-2' }} MAD
              </span>

              @if (p.oldPrice) {
                <span class="mono old-price">
                  {{ p.oldPrice | number:'1.2-2' }}
                </span>
              }

              @if (p.discount) {
                <span class="spec-chip spec-chip--danger">
                  -{{ p.discount }}%
                </span>
              }

            </div>

            @if (p.description) {
              <div class="description" [innerHTML]="p.description"></div>
            }

            @if (p.hasVariants && p.variants?.length) {

              <div class="variants">

                <span class="variants-label">
                  Choose an option
                </span>

                <div class="variant-chips">

                  @for (v of p.variants; track v.id) {

                    <button
                      type="button"
                      class="variant-chip"
                      [class.selected]="selectedVariant()?.id === v.id"
                      [disabled]="v.quantity === 0"
                      (click)="selectVariant(v)">

                      {{ variantLabel(v) }}

                      @if (v.quantity === 0) {
                        <span class="oos">
                          Sold out
                        </span>
                      }

                    </button>

                  }

                </div>

              </div>

            }

            <div class="stock-line">

              @if (currentStockOk()) {
                <span class="spec-chip spec-chip--success">
                  {{ 'product.inStock' | translate }}
                </span>
                <span class="spec-chip">
                  Available: {{ availableQuantity() }}
                </span>
              } @else {
                <span class="spec-chip spec-chip--danger">
                  {{ 'product.outOfStock' | translate }}
                </span>
              }

              @if (p.isBestSeller) {
                <span class="spec-chip spec-chip--accent">
                  Best seller
                </span>
              }

            </div>

            <div class="actions">

              <button
                mat-flat-button
                color="primary"
                [disabled]="!canAddToCart()"
                (click)="addToCart(p)">

                <mat-icon>shopping_bag</mat-icon>
                {{ 'product.addToCart' | translate }}

              </button>

              <button
                mat-stroked-button
                (click)="addToWishlist(p)">

                <mat-icon>{{ wishlistService.isSaved(p.productId, selectedVariant()?.id) ? 'favorite' : 'favorite_border' }}</mat-icon>
                {{ wishlistService.isSaved(p.productId, selectedVariant()?.id) ? 'Saved' : 'Wishlist' }}

              </button>

            </div>

          </div>

        </div>

        <!-- ============ REVIEWS & RATINGS ============ -->
        <section id="reviews" class="mt-12 border-t border-border pt-10">
          <h2 class="font-display text-xl font-bold text-ink">Ratings &amp; reviews</h2>

          <div class="mt-5">
            <app-rating-summary
              [average]="reviewStore.averageRating()"
              [total]="reviewStore.totalReviews()"
              [bars]="reviewStore.distributionBars()"
            ></app-rating-summary>
          </div>

          <div class="mt-8 max-w-xl">
            @if (!auth.isLoggedIn()) {
              <div class="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-ink-muted">
                <a routerLink="/login" class="font-semibold text-primary hover:underline">Sign in</a>
                to write a review.
              </div>
            } @else if (reviewStore.eligibilityLoading()) {
              <div class="h-24 animate-pulse rounded-xl bg-bg"></div>
            } @else if (reviewStore.eligibility()?.purchased) {
              <app-review-form
                [productId]="p.productId"
                [existingReview]="reviewStore.eligibility()?.existingReview ?? null"
                (submitted)="onReviewSubmit($event)"
              ></app-review-form>
            } @else {
              <div class="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-ink-muted">
                You need to purchase this product before writing a review.
              </div>
            }
          </div>

          <div class="mt-8 flex flex-col gap-3">
            @if (reviewStore.error()) {
              <p class="rounded-lg border border-danger bg-danger-tint px-4 py-3 text-sm text-danger">{{ reviewStore.error() }}</p>
            }

            @if (reviewStore.loading() && reviewStore.reviews().length === 0) {
              @for (i of [1, 2, 3]; track i) {
                <div class="h-28 animate-pulse rounded-xl bg-bg"></div>
              }
            } @else if (reviewStore.reviews().length === 0) {
              <p class="py-8 text-center text-sm text-ink-faint">No reviews yet — be the first to share your thoughts.</p>
            } @else {
              @for (r of reviewStore.reviews(); track r.id) {
                <app-review-card
                  [review]="r"
                  [isOwner]="r.id === reviewStore.eligibility()?.existingReview?.id"
                  (edit)="scrollToReviewForm()"
                  (delete)="onReviewDelete($event)"
                ></app-review-card>
              }

              @if (reviewStore.hasMore()) {
                <div class="mt-2 flex justify-center">
                  <button type="button" (click)="reviewStore.loadMore()" [disabled]="reviewStore.loading()"
                          class="rounded-full border border-border px-5 py-2 text-sm font-medium text-ink hover:border-primary hover:text-primary disabled:opacity-50">
                    {{ reviewStore.loading() ? 'Loading…' : 'Load more reviews' }}
                  </button>
                </div>
              }
            }
          </div>
        </section>

      } @else {

        <p>Product not found.</p>

      }

    }
  `,
  styles: [`
    .back { display: inline-flex; align-items: center; gap: 4px; color: var(--color-ink-muted); text-decoration: none; font-size: 14px; margin-bottom: 20px; }
    .layout { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
    @media (max-width: 768px) { .layout { grid-template-columns: 1fr; } }
    .gallery img, .placeholder {
      width: 100%; aspect-ratio: 1/1; border-radius: var(--radius-lg); object-fit: cover;
      background: var(--color-surface); border: 1px solid var(--color-border);
      display: flex; align-items: center; justify-content: center; color: var(--color-ink-faint);
    }
    .placeholder mat-icon { font-size: 56px; width: 56px; height: 56px; }
    .brand { display: block; color: var(--color-ink-muted); font-size: 13px; margin-top: 10px; }
    h1 { font-family: var(--font-display); font-size: 28px; margin: 6px 0 12px; }
    .price-row { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; }
    .price { font-size: 24px; font-weight: 700; }
    .old-price { color: var(--color-ink-faint); text-decoration: line-through; }
    .description { color: var(--color-ink-muted); line-height: 1.6; margin-bottom: 20px; }
    .description :is(h1,h2,h3,h4,h5,h6) { font-family: var(--font-display); color: var(--color-ink); margin: 16px 0 8px; line-height: 1.3; }
    .description h1 { font-size: 22px; } .description h2 { font-size: 19px; } .description h3 { font-size: 17px; }
    .description h4,.description h5,.description h6 { font-size: 15px; }
    .description p { margin: 0 0 10px; }
    .description ul,.description ol { margin: 0 0 10px; padding-left: 22px; }
    .description li { margin-bottom: 4px; }
    .description a { color: var(--color-primary); }
    .description img { max-width: 100%; border-radius: var(--radius-sm); margin: 8px 0; }
    .description blockquote { margin: 0 0 10px; padding-left: 12px; border-left: 3px solid var(--color-border); color: var(--color-ink-faint); }
    .variants { margin-bottom: 20px; }
    .variants-label { display: block; font-weight: 600; font-size: 13px; margin-bottom: 8px; }
    .variant-chips { display: flex; flex-wrap: wrap; gap: 8px; }
    .variant-chip {
      padding: 8px 14px; border-radius: var(--radius-sm); border: 1px solid var(--color-border);
      background: var(--color-surface); cursor: pointer; font-family: var(--font-mono); font-size: 13px;
    }
    .variant-chip.selected { border-color: var(--color-primary); background: var(--color-primary-tint); color: var(--color-primary-dark); }
    .variant-chip:disabled { opacity: 0.5; cursor: not-allowed; }
    .oos { display: block; font-size: 10px; }
    .stock-line { display: flex; gap: 8px; margin-bottom: 20px; }
    .actions { display: flex; gap: 12px; }
  `],
})
export class ProductDetailComponent implements OnInit {
  readonly loading = signal(true);
  readonly product = signal<ProductResponseDTO | null>(null);
  readonly selectedVariant = signal<ProductVariantDTO | null>(null);

  readonly selectedPrice = computed(() => {
    const p = this.product();
    const v = this.selectedVariant();
    if (v) return v.price;
    return p?.effectivePrice ?? 0;
  });

  readonly currentStockOk = computed(() => {
    const p = this.product();
    if (!p) return false;
    const v = this.selectedVariant();
    if (v) return v.quantity > 0;
    return p.inStock;
  });

  // Mirrors inventory-service's sellable quantity (kept in sync via the
  // inventory-sync call on every reserve/confirm/release/admin stock
  // change), so this is trustworthy enough to gate "Add to cart" against —
  // the backend still re-checks at order time regardless.
  readonly availableQuantity = computed(() => {
    const p = this.product();
    if (!p) return 0;
    const v = this.selectedVariant();
    if (v) return v.quantity ?? 0;
    return p.quantity ?? 0;
  });

  readonly canAddToCart = computed(() => {
    const p = this.product();
    if (!p) return false;
    if (p.hasVariants) return !!this.selectedVariant() && this.currentStockOk();
    return this.currentStockOk();
  });

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private cartService: CartService,
    public wishlistService: WishlistService,
    public auth: AuthService,
    private snackBar: MatSnackBar,
    public reviewStore: ReviewStore,
  ) {}

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.wishlistService.ensureLoaded();
    }

    const id = this.route.snapshot.paramMap.get('id')!;
    this.reviewStore.load(id);
    this.productService.getById(id).subscribe({
      next: (p) => {
        this.product.set(p);
        if (p.hasVariants && p.variants?.length) {
          const firstAvailable = p.variants.find((v) => v.quantity > 0) ?? p.variants[0];
          this.selectedVariant.set(firstAvailable);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  variantLabel(v: ProductVariantDTO): string {
    return [v.color, v.storage, v.ram].filter(Boolean).join(' / ') || `Option ${v.id}`;
  }

  selectVariant(v: ProductVariantDTO): void {
    this.selectedVariant.set(v);
  }

  addToCart(p: ProductResponseDTO): void {
    if (!this.requireLogin()) return;
    this.cartService.add({
      productId: p.productId,
      variantId: this.selectedVariant()?.id,
      quantity: 1,
    }).subscribe(() => this.snackBar.open(`${p.name} added to cart`, 'View cart', { duration: 3000 }));
  }

  addToWishlist(p: ProductResponseDTO): void {
    if (!this.requireLogin()) return;

    const variantId = this.selectedVariant()?.id;
    const existing = this.wishlistService.findEntry(p.productId, variantId);

    if (existing) {
      this.wishlistService.remove(existing.id).subscribe(() =>
        this.snackBar.open(`${p.name} removed from wishlist`, 'Dismiss', { duration: 2500 }));
      return;
    }

    this.wishlistService.add({
      productId: p.productId,
      variantId,
    }).subscribe(() => this.snackBar.open(`${p.name} added to wishlist`, 'Dismiss', { duration: 2500 }));
  }

  private requireLogin(): boolean {
    if (this.auth.isLoggedIn()) return true;
    this.auth.login();
    return false;
  }

  onReviewSubmit(event: { req: ReviewRequest; done: (ok: boolean) => void }): void {
    this.reviewStore.submit(event.req, (ok) => {
      event.done(ok);
      if (ok) {
        this.snackBar.open('Thanks for your review!', 'Dismiss', { duration: 3000 });
        // Rating just changed — the sidebar/header stars on this page are
        // still showing the pre-review snapshot fetched at page load.
        const id = this.product()?.productId;
        if (id) this.productService.getById(id).subscribe((p) => this.product.set(p));
      }
    });
  }

  onReviewDelete(reviewId: string): void {
    if (!confirm('Delete this review?')) return;
    this.reviewStore.delete(reviewId, (ok) => {
      if (ok) {
        this.snackBar.open('Review deleted', 'Dismiss', { duration: 2500 });
        const id = this.product()?.productId;
        if (id) this.productService.getById(id).subscribe((p) => this.product.set(p));
      } else {
        this.snackBar.open("Couldn't delete that review", 'Dismiss', { duration: 3000 });
      }
    });
  }

  scrollToReviewForm(): void {
    document.querySelector('app-review-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
