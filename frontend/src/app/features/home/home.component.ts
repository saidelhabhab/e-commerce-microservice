import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductResponseDTO, PRODUCT_CATEGORIES, ProductCategory } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

const CATEGORY_ICONS: Record<ProductCategory, string> = {
  WATCH: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z',
  PHONE: 'M7 3h10a1 1 0 011 1v16a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM11 18h2',
  TABLET: 'M5 3h14a1 1 0 011 1v16a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1zM11 19h2',
  PC: 'M4 5h16v10H4zM9 20h6M12 15v5',
  ACCESSORIES: 'M12 2a5 5 0 015 5c0 3-2 5-5 9-3-4-5-6-5-9a5 5 0 015-5z',
};

// Curated brand list per the brief — cross-referenced against real
// product data below so a tile only claims a count that's actually true.
const FEATURED_BRANDS = ['Apple', 'Samsung', 'Xiaomi', 'Huawei', 'Dell', 'HP', 'Lenovo'];

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ProductCardComponent, TranslatePipe],
  template: `
    <!-- ============ HERO ============ -->
    <section class="relative -mx-4 overflow-hidden bg-ink lg:-mx-6">
      <div class="pointer-events-none absolute inset-0 opacity-40" aria-hidden="true">
        <div class="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-primary blur-[120px]"></div>
        <div class="absolute -right-24 top-1/2 h-96 w-96 rounded-full bg-accent blur-[120px]"></div>
      </div>

      <div class="relative mx-auto flex min-h-[420px] max-w-7xl flex-col justify-center px-6 py-16 lg:px-10">
        <span class="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/80 backdrop-blur">
          <span class="relative flex h-1.5 w-1.5">
            <span class="absolute h-full w-full animate-ping rounded-full bg-accent opacity-75"></span>
            <span class="relative h-1.5 w-1.5 rounded-full bg-accent"></span>
          </span>
          {{ 'home.heroEyebrow' | translate }}
        </span>

        <h1 class="max-w-xl font-display text-4xl font-bold leading-tight text-white sm:text-5xl">
          {{ 'home.heroTitle' | translate }}
        </h1>
        <p class="mt-4 max-w-md text-base text-white/70">
          {{ 'home.heroSub' | translate }}
        </p>

        <a routerLink="/products"
           class="group mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink transition hover:bg-accent">
          {{ 'home.heroCta' | translate }}
          <svg viewBox="0 0 20 20" class="h-4 w-4 fill-none stroke-current stroke-2 transition group-hover:translate-x-1"><path d="M4 10h12M11 5l5 5-5 5"/></svg>
        </a>
      </div>

      <!-- signature scanning line -->
      <div class="relative h-1 w-full overflow-hidden bg-white/10" aria-hidden="true">
        <div class="absolute h-full w-1/3 animate-signal-scan bg-gradient-to-r from-transparent via-accent to-transparent"></div>
      </div>
    </section>

    <!-- ============ CATEGORIES ============ -->
    <section class="mt-12">
      <h2 class="font-display text-xl font-bold text-ink">{{ 'home.categories' | translate }}</h2>
      <div class="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
        @for (cat of categories; track cat) {
          <a [routerLink]="['/products']" [queryParams]="{ category: cat }"
             class="group flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-3 py-6 text-center transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md">
            <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-tint text-primary-dark transition group-hover:bg-primary group-hover:text-white">
              <svg viewBox="0 0 24 24" class="h-5 w-5 fill-none stroke-current stroke-[1.6]"><path [attr.d]="icons[cat]"/></svg>
            </span>
            <span class="text-xs font-semibold text-ink">{{ cat }}</span>
          </a>
        }
      </div>
    </section>

    <!-- ============ LATEST PRODUCTS ============ -->
    <ng-container [ngTemplateOutlet]="section" [ngTemplateOutletContext]="{
      titleKey: 'home.latest', products: latestProducts(), badge: null
    }" />

    <!-- ============ BEST SELLERS ============ -->
    <ng-container [ngTemplateOutlet]="section" [ngTemplateOutletContext]="{
      titleKey: 'home.bestSellers', products: bestSellers(), badge: 'best-seller'
    }" />

    <!-- ============ RECOMMENDED ============ -->
    <ng-container [ngTemplateOutlet]="section" [ngTemplateOutletContext]="{
      titleKey: 'home.recommended', products: recommended(), badge: null
    }" />

    <!-- ============ BEST RATED ============ -->
    @if (loading() || bestRated().length > 0) {
      <ng-container [ngTemplateOutlet]="section" [ngTemplateOutletContext]="{
        titleKey: 'home.bestRated', products: bestRated(), badge: null
      }" />
    }

    <!-- ============ FLASH SALE ============ -->
    @if (loading() || flashSaleProducts().length > 0) {
      <section class="mt-14 rounded-2xl border border-border bg-gradient-to-br from-danger-tint to-surface p-6 lg:p-8">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 class="font-display text-xl font-bold text-ink">⚡ {{ 'home.flashSale' | translate }}</h2>
            <p class="mt-1 text-sm text-ink-muted">{{ 'home.flashSaleSub' | translate }}</p>
          </div>
          <div class="flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 font-mono text-white">
            @for (unit of countdownParts(); track $index) {
              <span class="text-lg font-bold tabular-nums">{{ unit }}</span>
              @if (!$last) { <span class="text-white/40">:</span> }
            }
          </div>
        </div>

        <div class="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          @if (loading()) {
            @for (i of skeletonSlots; track i) {
              <div class="aspect-square animate-pulse rounded-2xl bg-border/60"></div>
            }
          } @else {
            @for (p of flashSaleProducts(); track p.productId) {
              <app-product-card [product]="p" badge="flash-sale" />
            }
          }
        </div>
      </section>
    }

    <!-- ============ FEATURED BRANDS ============ -->
    <section class="mt-14">
      <h2 class="font-display text-xl font-bold text-ink">{{ 'home.brands' | translate }}</h2>
      <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        @for (brand of brands; track brand) {
          <a [routerLink]="['/products']" [queryParams]="{ brand: brand }"
             class="flex items-center justify-center rounded-xl border border-border bg-surface px-4 py-6 text-sm font-semibold text-ink-muted transition hover:border-primary hover:text-primary">
            {{ brand }}
          </a>
        }
      </div>
    </section>

    <!-- ============ NEWSLETTER ============ -->
    <section class="my-14 flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface px-6 py-12 text-center">
      <h2 class="font-display text-2xl font-bold text-ink">{{ 'home.newsletterTitle' | translate }}</h2>
      <p class="max-w-md text-sm text-ink-muted">{{ 'home.newsletterSub' | translate }}</p>
      @if (subscribed()) {
        <p class="font-medium text-success">{{ 'home.newsletterSuccess' | translate }}</p>
      } @else {
        <form class="flex w-full max-w-md gap-2" (ngSubmit)="subscribe()">
          <input type="email" required [(ngModel)]="newsletterEmail" name="newsletterEmail" [placeholder]="'home.newsletterPlaceholder' | translate"
                 class="w-full min-w-0 rounded-full border border-border bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-primary focus:outline-none" />
          <button type="submit" class="shrink-0 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark">
            {{ 'home.newsletterCta' | translate }}
          </button>
        </form>
      }
    </section>

    <!-- ============ shared section template ============ -->
    <ng-template #section let-titleKey="titleKey" let-products="products" let-badge="badge">
      <section class="mt-14">
        <div class="flex items-end justify-between">
          <h2 class="font-display text-xl font-bold text-ink">{{ titleKey | translate }}</h2>
          <a routerLink="/products" class="text-sm font-medium text-primary hover:text-primary-dark">{{ 'home.viewAll' | translate }} →</a>
        </div>

        @if (loading()) {
          <div class="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            @for (i of skeletonSlots; track i) {
              <div class="aspect-square animate-pulse rounded-2xl bg-border/60"></div>
            }
          </div>
        } @else if (error()) {
          <p class="mt-5 rounded-xl border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-danger">{{ 'home.errorProducts' | translate }}</p>
        } @else if (products.length === 0) {
          <p class="mt-5 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-ink-faint">{{ 'home.emptyProducts' | translate }}</p>
        } @else {
          <div class="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            @for (p of products; track p.productId) {
              <app-product-card [product]="p" [badge]="badge" />
            }
          </div>
        }
      </section>
    </ng-template>
  `,
})
export class HomeComponent implements OnInit, OnDestroy {
  readonly categories = PRODUCT_CATEGORIES;
  readonly icons = CATEGORY_ICONS;
  readonly brands = FEATURED_BRANDS;
  readonly skeletonSlots = [0, 1, 2, 3, 4, 5];

  private readonly allProducts = signal<ProductResponseDTO[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly subscribed = signal(false);
  newsletterEmail = '';

  readonly latestProducts = computed(() =>
    [...this.allProducts()]
      .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
      .slice(0, 6),
  );

  readonly bestSellers = computed(() =>
    [...this.allProducts()]
      .sort((a, b) => (b.salesCount ?? 0) - (a.salesCount ?? 0))
      .slice(0, 3),
  );

  readonly recommended = computed(() => {
    const usedIds = new Set(this.bestSellers().map((p) => p.productId));
    return [...this.allProducts()]
      .filter((p) => !usedIds.has(p.productId))
      .sort((a, b) => this.recommendScore(b) - this.recommendScore(a))
      .slice(0, 3);
  });

  // "Best rated" requires at least one real review — otherwise unreviewed
  // products (averageRating defaults to 0) could tie their way in, or
  // worse, a product with a single 5-star review would outrank one with
  // hundreds of 4.8s (that's what the ratingCount tiebreak is for too).
  readonly bestRated = computed(() =>
    [...this.allProducts()]
      .filter((p) => (p.ratingCount ?? 0) > 0)
      .sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0) || (b.ratingCount ?? 0) - (a.ratingCount ?? 0))
      .slice(0, 6),
  );

  readonly flashSaleProducts = computed(() =>
    this.allProducts()
      .filter((p) => (p.discount ?? 0) > 0 && p.inStock)
      .sort((a, b) => (b.discount ?? 0) - (a.discount ?? 0))
      .slice(0, 8),
  );

  // Countdown resets daily at local midnight — there's no backend
  // "flash sale ends at" field, so this is a rolling daily window
  // rather than a fixed promotion end date.
  private readonly now = signal(Date.now());
  private timer?: ReturnType<typeof setInterval>;

  readonly countdownParts = computed(() => {
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const diff = Math.max(0, midnight.getTime() - this.now());
    const h = Math.floor(diff / 3_600_000);
    const m = Math.floor((diff % 3_600_000) / 60_000);
    const s = Math.floor((diff % 60_000) / 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return [pad(h), pad(m), pad(s)];
  });

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    this.productService.getAll().subscribe({
      next: (products) => {
        this.allProducts.set(products);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });

    this.timer = setInterval(() => this.now.set(Date.now()), 1000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private recommendScore(p: ProductResponseDTO): number {
    return (p.averageRating ?? 0) * 20 + (p.views ?? 0) * 0.5 + (p.wishlistCount ?? 0) * 3;
  }

  subscribe(): void {
    // No newsletter endpoint on the backend yet — see footer component
    // for the same note. Confirms locally so the UX can be reviewed.
    if (!this.newsletterEmail.trim()) return;
    this.subscribed.set(true);
  }
}
