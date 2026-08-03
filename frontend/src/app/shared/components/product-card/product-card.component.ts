import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  ViewChild,
  computed,
  signal,
} from '@angular/core';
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
    <!-- Scroll-reveal: starts hidden, IntersectionObserver in the class
         below flips visible() once this card enters the viewport, at which
         point animate-fade-up plays with a per-card delay driven by
         [index] — so a grid of cards cascades in staggered rather than
         popping in all at once. [index] is optional (defaults to 0), so
         every existing call site that doesn't pass it still works exactly
         as before, just without stagger. -->
    <div #cardRoot
         class="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/10"
         [class.opacity-0]="!visible()"
         [class.animate-fade-up]="visible()"
         [style.animation-delay.ms]="revealDelay()">
      @if (badge) {
        <span class="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-white shadow-sm ring-1 ring-white/40"
              [class]="badgeClasses()">
          {{ badgeLabel() }}
        </span>
      }

      @if (product.discount && product.discount > 0) {
        <span class="absolute right-3 top-3 z-10 rounded-full bg-gradient-to-br from-danger to-rose-600 px-2 py-1 text-[11px] font-bold text-white shadow-sm ring-1 ring-white/40">
          -{{ product.discount }}%
        </span>
      }

      <button type="button" (click)="toggleWishlist($event)" aria-label="Toggle wishlist"
              class="absolute right-3 top-11 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-surface/70 text-ink-muted shadow-sm backdrop-blur-md transition hover:scale-110 hover:text-danger"
              [class.animate-pop]="justToggledWishlist()">
        <svg viewBox="0 0 24 24" class="h-4 w-4" [class.fill-danger]="isSaved()" [class.stroke-danger]="isSaved()"
             [class.fill-none]="!isSaved()" [class.stroke-current]="!isSaved()" style="stroke-width:2">
          <path d="M12 21s-7.5-4.6-10-9.1C.4 8.7 2 5 5.6 5c2 0 3.4 1 4.4 2.4C11 6 12.4 5 14.4 5 18 5 19.6 8.7 22 11.9 19.5 16.4 12 21 12 21z"/>
        </svg>
      </button>

      <a [routerLink]="['/products', product.productId]" class="relative block aspect-square overflow-hidden bg-bg">
        @if (product.mainImage || product.imageUrl) {
          <img [src]="product.mainImage || product.imageUrl" [alt]="product.name"
               class="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-110" loading="lazy" />
        } @else {
          <div class="flex h-full w-full items-center justify-center text-ink-faint">
            <svg viewBox="0 0 24 24" class="h-10 w-10 fill-none stroke-current stroke-1"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/></svg>
          </div>
        }
        <!-- Cinematic scrim: fades in on hover so the top badges/actions
             pop more against the (now slightly darkened) image beneath. -->
        <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 transition duration-300 group-hover:opacity-100" aria-hidden="true"></div>
      </a>

      <div class="flex flex-1 flex-col gap-1.5 p-4">
        @if (product.brand) {
          <span class="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{{ product.brand }}</span>
        }
        <a [routerLink]="['/products', product.productId]" class="line-clamp-2 font-display text-sm font-semibold text-ink transition hover:text-primary">
          {{ product.name }}
        </a>

        <app-star-rating [average]="product.averageRating" [count]="product.ratingCount" [size]="3.5" [showCount]="true" />

        <div class="mt-auto flex items-end justify-between pt-2">
          <div class="flex items-baseline gap-2">
            <span class="font-mono text-base font-bold text-ink">{{ product.effectivePrice | number: '1.2-2' }} MAD</span>
            @if (product.oldPrice && product.oldPrice > product.effectivePrice) {
              <span class="font-mono text-xs text-danger/70 line-through">{{ product.oldPrice | number: '1.2-2' }}</span>
            }
          </div>
          @if (!product.hasVariants && product.inStock) {
            <button type="button" (click)="quickAdd($event)" [disabled]="adding()"
                    aria-label="Add to cart"
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-dark text-white shadow-sm transition hover:scale-110 hover:shadow-md disabled:opacity-60"
                    [class.bg-success]="justAdded()">
              @if (justAdded()) {
                <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-2"><path d="M5 12l4 4 10-10"/></svg>
              } @else {
                <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-2"><path d="M12 5v14M5 12h14"/></svg>
              }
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
export class ProductCardComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) product!: ProductResponseDTO;
  @Input() badge: ProductCardBadge = null;
  // Purely presentational, optional, defaults to 0 — lets a parent @for
  // loop pass [index]="$index" to get a staggered reveal across a grid.
  // Existing call sites that don't pass it are unaffected.
  @Input() index = 0;
  @Output() addedToCart = new EventEmitter<void>();

  @ViewChild('cardRoot') private cardRoot!: ElementRef<HTMLElement>;

  readonly adding = signal(false);
  readonly justAdded = signal(false);
  readonly justToggledWishlist = signal(false);
  readonly visible = signal(false);

  private observer?: IntersectionObserver;
  private addedTimer?: ReturnType<typeof setTimeout>;
  private popTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private auth: AuthService,
    private cartService: CartService,
    private wishlistService: WishlistService,
  ) {}

  readonly isSaved = computed(() => this.wishlistService.isSaved(this.product.productId));

  // Cap the delay so a card near the end of a long grid doesn't sit
  // invisible for a full second waiting its turn.
  readonly revealDelay = computed(() => Math.min(this.index * 60, 480));

  ngAfterViewInit(): void {
    if (typeof IntersectionObserver === 'undefined') {
      // SSR / unsupported environment fallback — never hide content.
      this.visible.set(true);
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          this.visible.set(true);
          this.observer?.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
    );
    this.observer.observe(this.cardRoot.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    if (this.addedTimer) clearTimeout(this.addedTimer);
    if (this.popTimer) clearTimeout(this.popTimer);
  }

  badgeClasses(): string {
    switch (this.badge) {
      case 'best-seller': return 'bg-gradient-to-r from-accent to-amber-400 text-ink';
      case 'new': return 'bg-gradient-to-r from-primary to-primary-dark';
      case 'flash-sale': return 'bg-gradient-to-r from-danger to-orange-500';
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
      next: () => {
        this.adding.set(false);
        this.justAdded.set(true);
        this.addedToCart.emit();
        this.addedTimer = setTimeout(() => this.justAdded.set(false), 1400);
      },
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
    this.justToggledWishlist.set(true);
    this.popTimer = setTimeout(() => this.justToggledWishlist.set(false), 350);
  }
}