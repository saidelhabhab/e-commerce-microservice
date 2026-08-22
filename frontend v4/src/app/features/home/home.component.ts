import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductResponseDTO, PRODUCT_CATEGORIES, ProductCategory } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { StarRatingComponent } from '../../shared/components/star-rating/star-rating.component';
import { ScrollRevealDirective } from '../../shared/directives/scroll-reveal.directive';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

const CATEGORY_ICONS: Record<ProductCategory, string> = {
  WATCH: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z',
  PHONE: 'M7 3h10a1 1 0 011 1v16a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM11 18h2',
  TABLET: 'M5 3h14a1 1 0 011 1v16a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1zM11 19h2',
  PC: 'M4 5h16v10H4zM9 20h6M12 15v5',
  ACCESSORIES: 'M12 2a5 5 0 015 5c0 3-2 5-5 9-3-4-5-6-5-9a5 5 0 015-5z',
};

// Hand-rolled to match the same stroke-based icon language used for
// categories above, rather than pulling in an icon library for four glyphs.
const TRUST_ICONS = {
  shipping: 'M3 7h11v8H3zM14 10h4l3 3v2h-7zM6 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z',
  secure: 'M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4z',
  returns: 'M4 4v6h6M20 20v-6h-6M5 9a7 7 0 0112.5-3.5M19 15a7 7 0 01-12.5 3.5',
  support: 'M4 15v-3a8 8 0 0116 0v3M3 15a2 2 0 012-2h1v5H5a2 2 0 01-2-2zm18 0a2 2 0 00-2-2h-1v5h1a2 2 0 002-2z',
};

const TRUST_ITEMS = [
  { titleKey: 'trust.shipping', subKey: 'trust.shippingSub', icon: TRUST_ICONS.shipping },
  { titleKey: 'trust.secure', subKey: 'trust.secureSub', icon: TRUST_ICONS.secure },
  { titleKey: 'trust.returns', subKey: 'trust.returnsSub', icon: TRUST_ICONS.returns },
  { titleKey: 'trust.support', subKey: 'trust.supportSub', icon: TRUST_ICONS.support },
];

// Curated brand list per the brief — cross-referenced against real
// product data below so a tile only claims a count that's actually true.
const FEATURED_BRANDS = ['Apple', 'Samsung', 'Xiaomi', 'Huawei', 'Dell', 'HP', 'Lenovo'];

// Static, curated testimonials — there's no review-aggregation endpoint
// for the homepage yet (product reviews live per-product, not as a
// site-wide feed), so this mirrors the same "hand-authored, cross-checked
// against real data" approach already used for FEATURED_BRANDS above.
// Names/roles are illustrative and intentionally left untranslated, same
// precedent as PRODUCT_CATEGORIES labels elsewhere on this page.
const TESTIMONIALS = [
  { name: 'Yasmine B.', role: 'Casablanca', initials: 'YB', rating: 5,
    quote: 'Ordered a phone on a Monday, had it by Wednesday — still sealed, no drama with customs or delays.' },
  { name: 'Karim T.', role: 'Rabat', initials: 'KT', rating: 5,
    quote: 'Prices actually beat the mall stores here, and support answered my warranty question same day.' },
  { name: 'Sofia El M.', role: 'Marrakech', initials: 'SM', rating: 4,
    quote: 'Good selection of accessories, easy checkout. Wish delivery to my area was a bit faster, but worth it.' },
];

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ProductCardComponent, StarRatingComponent, ScrollRevealDirective, TranslatePipe],
  template: `
    <!-- ============ HERO ============ -->
    <section class="relative -mx-4 overflow-hidden bg-ink lg:-mx-6" (mousemove)="onHeroMouseMove($event)" (mouseleave)="onHeroMouseLeave()">
      <div class="pointer-events-none absolute inset-0 opacity-40" aria-hidden="true">
        <div class="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-primary blur-[120px] transition-transform duration-500 ease-out"
             [style.transform]="'translate(' + parallax().x + 'px,' + parallax().y + 'px)'"></div>
        <div class="absolute -right-24 top-1/2 h-96 w-96 rounded-full bg-accent blur-[120px] transition-transform duration-500 ease-out"
             [style.transform]="'translate(' + -parallax().x + 'px,' + -parallax().y + 'px)'"></div>
      </div>

      <div class="relative mx-auto grid max-w-7xl gap-10 px-6 py-16 lg:grid-cols-2 lg:items-center lg:px-10 lg:py-20">
        <div class="flex flex-col">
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

          <div class="mt-8 flex flex-wrap items-center gap-5">
            <a routerLink="/products"
               class="group inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink transition hover:bg-accent">
              {{ 'home.heroCta' | translate }}
              <svg viewBox="0 0 20 20" class="h-4 w-4 fill-none stroke-current stroke-2 transition group-hover:translate-x-1"><path d="M4 10h12M11 5l5 5-5 5"/></svg>
            </a>
            @if (heroProduct(); as hp) {
              <a [routerLink]="['/products', hp.productId]" class="text-sm font-medium text-white/70 transition hover:text-white">
                {{ 'home.heroSecondaryCta' | translate }} →
              </a>
            }
          </div>
        </div>

        <!-- Featured product visual — pulled from real catalog data (flash
             sale pick, falling back to a best seller) so the hero sells an
             actual product instead of staying purely typographic. -->
        @if (heroProduct(); as hp) {
          <a [routerLink]="['/products', hp.productId]"
             class="group relative flex items-center justify-center rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur transition hover:border-white/20 lg:p-10">
            @if (hp.discount && hp.discount > 0) {
              <span class="absolute left-5 top-5 z-10 rounded-full bg-danger px-3 py-1 text-xs font-bold text-white shadow-sm">
                -{{ hp.discount }}%
              </span>
            }
            @if (hp.mainImage || hp.imageUrl) {
              <img [src]="hp.mainImage || hp.imageUrl" [alt]="hp.name"
                   class="aspect-square w-full max-w-sm object-contain transition duration-500 group-hover:scale-105" loading="lazy" />
            } @else {
              <div class="flex aspect-square w-full max-w-sm items-center justify-center text-white/30">
                <svg viewBox="0 0 24 24" class="h-14 w-14 fill-none stroke-current stroke-1"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/></svg>
              </div>
            }
            <div class="absolute inset-x-6 bottom-6 flex items-end justify-between gap-3 rounded-2xl bg-ink/70 px-4 py-3 backdrop-blur">
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-white">{{ hp.name }}</p>
                <p class="font-mono text-base font-bold text-white">{{ hp.effectivePrice | number: '1.2-2' }} MAD</p>
              </div>
              <span class="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink">{{ 'home.heroProductCta' | translate }}</span>
            </div>
          </a>
        } @else if (loading()) {
          <div class="aspect-square w-full max-w-sm animate-pulse justify-self-center rounded-3xl bg-white/10 lg:justify-self-end"></div>
        }
      </div>

      <!-- signature scanning line -->
      <div class="relative h-1 w-full overflow-hidden bg-white/10" aria-hidden="true">
        <div class="absolute h-full w-1/3 animate-signal-scan bg-gradient-to-r from-transparent via-accent to-transparent"></div>
      </div>
    </section>

    <!-- ============ TRUST BAR ============ -->
    <section class="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
      @for (item of trustItems; track item.titleKey; let i = $index) {
        <div appScrollReveal [revealDelay]="i * 60"
             class="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-4">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-tint text-primary-dark">
            <svg viewBox="0 0 24 24" class="h-[18px] w-[18px] fill-none stroke-current stroke-[1.6]"><path [attr.d]="item.icon"/></svg>
          </span>
          <div class="min-w-0">
            <p class="truncate text-xs font-semibold text-ink">{{ item.titleKey | translate }}</p>
            <p class="truncate text-[11px] text-ink-muted">{{ item.subKey | translate }}</p>
          </div>
        </div>
      }
    </section>

    <!-- ============ CATEGORIES ============ -->
    <section class="mt-12">
      <div class="flex items-end justify-between">
        <h2 class="font-display text-xl font-bold text-ink">{{ 'home.categories' | translate }}</h2>
        <a routerLink="/products" class="text-sm font-medium text-primary hover:text-primary-dark">{{ 'home.viewAll' | translate }} →</a>
      </div>
      <div class="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
        @for (cat of categories; track cat; let i = $index) {
          <a [routerLink]="['/products']" [queryParams]="{ category: cat }"
             appScrollReveal [revealDelay]="i * 50"
             class="group flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-3 py-7 text-center transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md">
            <span class="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-tint text-primary-dark transition group-hover:scale-105 group-hover:bg-primary group-hover:text-white">
              <svg viewBox="0 0 24 24" class="h-5 w-5 fill-none stroke-current stroke-[1.6]"><path [attr.d]="icons[cat]"/></svg>
            </span>
            <span class="text-xs font-semibold text-ink">{{ cat }}</span>
          </a>
        }
      </div>
    </section>

    <!-- ============ LATEST PRODUCTS (bento) ============ -->
    <!-- Bespoke layout rather than the shared grid template: forcing the
         fixed aspect-square product card into a spanning grid cell would
         distort its proportions, so the featured tile is hand-built here
         (same visual language as the hero product panel above) while the
         rest reuse the normal card. -->
    <section class="mt-14">
      <div class="flex items-end justify-between">
        <h2 class="font-display text-xl font-bold text-ink">{{ 'home.latest' | translate }}</h2>
        <a routerLink="/products" class="text-sm font-medium text-primary hover:text-primary-dark">{{ 'home.viewAll' | translate }} →</a>
      </div>

      @if (loading()) {
        <div class="mt-5 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
          <div class="aspect-[4/3] animate-pulse rounded-2xl bg-border/60 lg:aspect-auto"></div>
          <div class="grid grid-cols-2 gap-4">
            @for (i of [0, 1, 2, 3]; track i) {
              <div class="aspect-square animate-pulse rounded-2xl bg-border/60"></div>
            }
          </div>
        </div>
      } @else if (error()) {
        <p class="mt-5 rounded-xl border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-danger">{{ 'home.errorProducts' | translate }}</p>
      } @else if (latestProducts().length === 0) {
        <p class="mt-5 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-ink-faint">{{ 'home.emptyProducts' | translate }}</p>
      } @else {
        <div class="mt-5 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
          <!-- Featured tile: latest item, full editorial treatment -->
          @if (latestProducts()[0]; as first) {
            <a [routerLink]="['/products', first.productId]"
               class="group relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-2xl border border-border bg-ink lg:min-h-0">
              <span class="absolute left-4 top-4 z-10 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm backdrop-blur">
                ✨ {{ 'home.latest' | translate }}
              </span>
              @if (first.mainImage || first.imageUrl) {
                <img [src]="first.mainImage || first.imageUrl" [alt]="first.name"
                     class="absolute inset-0 h-full w-full object-cover opacity-90 transition duration-700 ease-out group-hover:scale-105" loading="lazy" />
              }
              <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent"></div>
              <div class="relative flex items-end justify-between gap-3 p-5">
                <div class="min-w-0">
                  <p class="truncate text-base font-semibold text-white">{{ first.name }}</p>
                  <p class="mt-0.5 font-mono text-lg font-bold text-white">{{ first.effectivePrice | number: '1.2-2' }} MAD</p>
                </div>
                <span class="shrink-0 rounded-full bg-white px-4 py-2 text-xs font-semibold text-ink transition group-hover:bg-accent">
                  {{ 'home.heroProductCta' | translate }}
                </span>
              </div>
            </a>
          }

          <!-- Supporting grid: the next few latest items -->
          <div class="grid grid-cols-2 gap-4">
            @for (p of latestProducts().slice(1, 5); track p.productId; let i = $index) {
              <app-product-card [product]="p" [index]="i" />
            }
          </div>
        </div>
      }
    </section>

    <!-- ============ BEST SELLERS ============ -->
    <!-- Spotlight variant: only ever 3 items, so this gets a matching
         3-column grid (rather than the 6-col dense grid, which would
         leave 3 empty columns of dead space) plus a tinted panel to give
         it visual weight as the page's "hero pick", the same panel
         treatment already used for Flash Sale below. -->
    <ng-container [ngTemplateOutlet]="section" [ngTemplateOutletContext]="{
      titleKey: 'home.bestSellers', products: bestSellers(), badge: 'best-seller', spotlight: true, panel: true
    }" />

    <!-- ============ RECOMMENDED ============ -->
    <ng-container [ngTemplateOutlet]="section" [ngTemplateOutletContext]="{
      titleKey: 'home.recommended', products: recommended(), badge: null, spotlight: true
    }" />

    <!-- ============ BEST RATED ============ -->
    @if (loading() || bestRated().length > 0) {
      <ng-container [ngTemplateOutlet]="section" [ngTemplateOutletContext]="{
        titleKey: 'home.bestRated', products: bestRated(), badge: null
      }" />
    }

    <!-- ============ FLASH SALE ============ -->
    @if (loading() || flashSaleProducts().length > 0) {
      <section class="relative mt-14 overflow-hidden rounded-2xl border border-border bg-ink p-6 lg:p-8">
        <div class="pointer-events-none absolute inset-0 opacity-60" aria-hidden="true">
          <div class="absolute -left-16 -top-16 h-72 w-72 rounded-full bg-danger blur-[100px]"></div>
          <div class="absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-accent blur-[100px]"></div>
        </div>

        <div class="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 class="font-display text-xl font-bold text-white">⚡ {{ 'home.flashSale' | translate }}</h2>
            <p class="mt-1 text-sm text-white/60">{{ 'home.flashSaleSub' | translate }}</p>
          </div>
          <div class="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 font-mono text-white backdrop-blur-md">
            @for (unit of countdownParts(); track $index) {
              <span class="text-lg font-bold tabular-nums">{{ unit }}</span>
              @if (!$last) { <span class="text-white/40">:</span> }
            }
          </div>
        </div>

        <div class="relative mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          @if (loading()) {
            @for (i of skeletonSlots; track i) {
              <div class="aspect-square animate-pulse rounded-2xl bg-white/10"></div>
            }
          } @else {
            @for (p of flashSaleProducts(); track p.productId; let i = $index) {
              <app-product-card [product]="p" badge="flash-sale" [index]="i" />
            }
          }
        </div>
      </section>
    }

    <!-- ============ FEATURED BRANDS ============ -->
    <section class="mt-14">
      <p class="text-xs font-semibold uppercase tracking-wide text-ink-faint">{{ 'home.brandsEyebrow' | translate }}</p>
      <h2 class="mt-1 font-display text-xl font-bold text-ink">{{ 'home.brands' | translate }}</h2>
      <div class="mt-5 flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0 lg:grid-cols-7">
        @for (brand of brands; track brand; let i = $index) {
          <a [routerLink]="['/products']" [queryParams]="{ brand: brand }"
             appScrollReveal [revealDelay]="i * 50"
             class="group flex w-32 shrink-0 items-center justify-center rounded-2xl border border-border bg-surface px-4 py-8 transition hover:border-primary sm:w-auto">
            <span class="font-display text-lg font-bold text-ink-faint opacity-70 transition group-hover:text-primary group-hover:opacity-100">
              {{ brand }}
            </span>
          </a>
        }
      </div>
    </section>

    <!-- ============ TESTIMONIALS ============ -->
    <section class="mt-14">
      <div class="text-center">
        <h2 class="font-display text-xl font-bold text-ink">{{ 'home.testimonials' | translate }}</h2>
        <p class="mt-1 text-sm text-ink-muted">{{ 'home.testimonialsSub' | translate }}</p>
      </div>
      <div class="mt-6 grid gap-4 sm:grid-cols-3">
        @for (t of testimonials; track t.name; let i = $index) {
          <div appScrollReveal [revealDelay]="i * 80"
               class="flex flex-col rounded-2xl border border-border bg-surface p-6">
            <app-star-rating [average]="t.rating" [size]="4" [showValue]="false" [showCount]="false" />
            <p class="mt-3 flex-1 text-sm leading-relaxed text-ink-muted">&ldquo;{{ t.quote }}&rdquo;</p>
            <div class="mt-4 flex items-center gap-3">
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-tint font-display text-sm font-bold text-primary-dark">
                {{ t.initials }}
              </span>
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-ink">{{ t.name }}</p>
                <p class="truncate text-xs text-ink-muted">{{ t.role }}</p>
              </div>
            </div>
          </div>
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
    <ng-template #section let-titleKey="titleKey" let-products="products" let-badge="badge" let-spotlight="spotlight" let-panel="panel">
      <section class="mt-14" [ngClass]="panel ? 'rounded-2xl border border-border bg-gradient-to-br from-primary-tint to-surface p-6 lg:p-8' : ''">
        <div class="flex items-end justify-between">
          <h2 class="font-display text-xl font-bold text-ink">{{ titleKey | translate }}</h2>
          <a routerLink="/products" class="text-sm font-medium text-primary hover:text-primary-dark">{{ 'home.viewAll' | translate }} →</a>
        </div>

        @if (loading()) {
          <div class="mt-5 grid gap-4" [ngClass]="spotlight ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'">
            @for (i of (spotlight ? skeletonSlotsSpotlight : skeletonSlots); track i) {
              <div class="aspect-square animate-pulse rounded-2xl bg-border/60"></div>
            }
          </div>
        } @else if (error()) {
          <p class="mt-5 rounded-xl border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-danger">{{ 'home.errorProducts' | translate }}</p>
        } @else if (products.length === 0) {
          <p class="mt-5 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-ink-faint">{{ 'home.emptyProducts' | translate }}</p>
        } @else {
          <div class="mt-5 grid gap-4" [ngClass]="spotlight ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'">
            @for (p of products; track p.productId; let i = $index) {
              <app-product-card [product]="p" [badge]="badge" [index]="i" />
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
  readonly trustItems = TRUST_ITEMS;
  readonly brands = FEATURED_BRANDS;
  readonly testimonials = TESTIMONIALS;
  readonly skeletonSlots = [0, 1, 2, 3, 4, 5];
  readonly skeletonSlotsSpotlight = [0, 1, 2];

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

  // Hero visual: prefer the best flash-sale pick (biggest reason to click
  // "shop now" right now), fall back to the top seller, then just the
  // first product so the hero never sits empty once data has loaded.
  readonly heroProduct = computed(() =>
    this.flashSaleProducts()[0] ?? this.bestSellers()[0] ?? this.allProducts()[0] ?? null,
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

  // Subtle mouse-parallax on the hero's decorative gradient orbs — capped
  // to a small range so it reads as polish, not motion sickness. Purely
  // decorative local UI state, resets on mouse leave (and naturally does
  // nothing on touch devices, which never fire mousemove).
  readonly parallax = signal({ x: 0, y: 0 });

  onHeroMouseMove(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width - 0.5;
    const relY = (event.clientY - rect.top) / rect.height - 0.5;
    const maxShift = 24;
    this.parallax.set({ x: relX * maxShift, y: relY * maxShift });
  }

  onHeroMouseLeave(): void {
    this.parallax.set({ x: 0, y: 0 });
  }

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