import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductResponseDTO } from '../../../core/models/product.model';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { StarRatingComponent } from '../star-rating/star-rating.component';

export type ProductCardBadge = 'best-seller' | 'new' | 'flash-sale' | null;

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CommonModule, RouterLink, StarRatingComponent],
  template: `
    <div class="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      @if (badge) {
        <span class="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm"
              [class]="badgeClasses()">
          {{ badgeLabel() }}
        </span>
      }

      @if (product.discount && product.discount > 0) {
        <span class="absolute right-3 top-3 z-10 rounded-full bg-danger px-2 py-1 text-[11px] font-bold text-white shadow-sm">
          -{{ product.discount }}%
        </span>
      }

      <button type="button" (click)="toggleWishlist($event)" aria-label="Toggle wishlist"
              class="absolute right-3 top-11 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-surface/90 text-ink-muted shadow-sm backdrop-blur hover:text-danger">
        <svg viewBox="0 0 24 24" class="h-4 w-4" [class.fill-danger]="isSaved()" [class.stroke-danger]="isSaved()"
             [class.fill-none]="!isSaved()" [class.stroke-current]="!isSaved()" style="stroke-width:2">
          <path d="M12 21s-7.5-4.6-10-9.1C.4 8.7 2 5 5.6 5c2 0 3.4 1 4.4 2.4C11 6 12.4 5 14.4 5 18 5 19.6 8.7 22 11.9 19.5 16.4 12 21 12 21z"/>
        </svg>
      </button>

      <a [routerLink]="['/products', product.productId]" class="block aspect-square overflow-hidden bg-bg">
        @if (product.mainImage || product.imageUrl) {
          <img [src]="product.mainImage || product.imageUrl" [alt]="product.name"
               class="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" />
        } @else {
          <div class="flex h-full w-full items-center justify-center text-ink-faint">
            <svg viewBox="0 0 24 24" class="h-10 w-10 fill-none stroke-current stroke-1"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/></svg>
          </div>
        }
      </a>

      <div class="flex flex-1 flex-col gap-1.5 p-4">
        @if (product.brand) {
          <span class="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{{ product.brand }}</span>
        }
        <a [routerLink]="['/products', product.productId]" class="line-clamp-2 font-display text-sm font-semibold text-ink hover:text-primary">
          {{ product.name }}
        </a>

        <app-star-rating [average]="product.averageRating" [count]="product.ratingCount" [size]="3.5" [showCount]="true" />

        <div class="mt-auto flex items-end justify-between pt-2">
          <div class="flex items-baseline gap-2">
            <span class="font-mono text-base font-bold text-ink">{{ product.effectivePrice | number: '1.2-2' }} MAD</span>
            @if (product.oldPrice && product.oldPrice > product.effectivePrice) {
              <span class="font-mono text-xs text-ink-faint line-through">{{ product.oldPrice | number: '1.2-2' }}</span>
            }
          </div>
          @if (!product.hasVariants && product.inStock) {
            <button type="button" (click)="quickAdd($event)" [disabled]="adding()"
                    aria-label="Add to cart"
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white transition hover:bg-primary-dark disabled:opacity-60">
              <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-2"><path d="M12 5v14M5 12h14"/></svg>
            </button>
          }
        </div>
        @if (!product.inStock) {
          <span class="text-xs font-semibold text-danger">Out of stock</span>
        }
      </div>
    </div>
  `,
})
export class ProductCardComponent {
  @Input({ required: true }) product!: ProductResponseDTO;
  @Input() badge: ProductCardBadge = null;
  @Output() addedToCart = new EventEmitter<void>();

  readonly adding = signal(false);

  constructor(
    private auth: AuthService,
    private cartService: CartService,
    private wishlistService: WishlistService,
  ) {}

  readonly isSaved = computed(() => this.wishlistService.isSaved(this.product.productId));

  badgeClasses(): string {
    switch (this.badge) {
      case 'best-seller': return 'bg-accent text-ink';
      case 'new': return 'bg-primary text-white';
      case 'flash-sale': return 'bg-danger text-white';
      default: return '';
    }
  }

  badgeLabel(): string {
    switch (this.badge) {
      case 'best-seller': return '🔥 Best Seller';
      case 'new': return 'New';
      case 'flash-sale': return 'Flash Sale';
      default: return '';
    }
  }

  quickAdd(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.auth.isLoggedIn()) {
      this.auth.login();
      return;
    }
    this.adding.set(true);
    this.cartService.add({ productId: this.product.productId, quantity: 1 }).subscribe({
      next: () => { this.adding.set(false); this.addedToCart.emit(); },
      error: () => this.adding.set(false),
    });
  }

  toggleWishlist(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.auth.isLoggedIn()) {
      this.auth.login();
      return;
    }
    const existing = this.wishlistService.findEntry(this.product.productId);
    if (existing) {
      this.wishlistService.remove(existing.id).subscribe();
    } else {
      this.wishlistService.add({ productId: this.product.productId }).subscribe();
    }
  }
}
