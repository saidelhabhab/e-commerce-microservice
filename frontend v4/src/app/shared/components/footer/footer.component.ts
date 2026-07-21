import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PRODUCT_CATEGORIES, ProductCategory } from '../../../core/models/product.model';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, TranslatePipe],
  template: `
    <footer class="mt-16 border-t border-border bg-surface">
      <div class="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-12 sm:grid-cols-3 lg:grid-cols-6 lg:px-6">
        <!-- About / brand -->
        <div class="col-span-2">
          <a routerLink="/" class="flex items-center gap-2">
            <span class="flex items-end gap-[2px]" aria-hidden="true">
              <span class="h-2 w-1 rounded-sm bg-primary"></span>
              <span class="h-3 w-1 rounded-sm bg-primary"></span>
              <span class="h-4 w-1 rounded-sm bg-accent"></span>
            </span>
            <span class="font-display text-base font-bold text-ink">SIGNAL<span class="font-medium text-ink-muted">store</span></span>
          </a>
          <p class="mt-3 max-w-xs text-sm leading-relaxed text-ink-muted">
            Phones, watches, tablets and PCs — curated and shipped from our own warehouse network.
          </p>
          <div class="mt-4 flex gap-3">
            @for (s of socials; track s.name) {
              <a [href]="s.href" [attr.aria-label]="s.name" target="_blank" rel="noopener"
                 class="flex h-8 w-8 items-center justify-center rounded-full border border-border text-ink-muted hover:border-primary hover:text-primary">
                <span class="text-xs font-semibold" [innerHTML]="s.glyph"></span>
              </a>
            }
          </div>
        </div>

        <!-- Categories -->
        <div>
          <h3 class="font-display text-sm font-semibold text-ink">{{ 'footer.categories' | translate }}</h3>
          <ul class="mt-3 space-y-2">
            @for (cat of categories; track cat) {
              <li>
                <a [routerLink]="['/products']" [queryParams]="{ category: cat }" class="text-sm text-ink-muted hover:text-primary">{{ cat }}</a>
              </li>
            }
          </ul>
        </div>

        <!-- Useful links -->
        <div>
          <h3 class="font-display text-sm font-semibold text-ink">{{ 'footer.links' | translate }}</h3>
          <ul class="mt-3 space-y-2">
            <li><a routerLink="/about" class="text-sm text-ink-muted hover:text-primary">About</a></li>
            <li><a routerLink="/promotions" class="text-sm text-ink-muted hover:text-primary">Promotions</a></li>
            <li><a routerLink="/products" class="text-sm text-ink-muted hover:text-primary">Catalog</a></li>
            <li><a routerLink="/wishlist" class="text-sm text-ink-muted hover:text-primary">Wishlist</a></li>
          </ul>
        </div>

        <!-- Support / contact -->
        <div>
          <h3 class="font-display text-sm font-semibold text-ink">{{ 'footer.support' | translate }}</h3>
          <ul class="mt-3 space-y-2">
            <li><a routerLink="/contact" class="text-sm text-ink-muted hover:text-primary">{{ 'footer.contact' | translate }}</a></li>
            <li><a routerLink="/orders" class="text-sm text-ink-muted hover:text-primary">Track an order</a></li>
            <li><a routerLink="/contact" class="text-sm text-ink-muted hover:text-primary">Returns</a></li>
          </ul>
        </div>

        <!-- Newsletter -->
        <div class="col-span-2 sm:col-span-1 lg:col-span-2">
          <h3 class="font-display text-sm font-semibold text-ink">{{ 'footer.newsletter' | translate }}</h3>
          <p class="mt-3 text-sm text-ink-muted">{{ 'home.newsletterSub' | translate }}</p>
          @if (subscribed()) {
            <p class="mt-3 text-sm font-medium text-success">{{ 'home.newsletterSuccess' | translate }}</p>
          } @else {
            <form class="mt-3 flex gap-2" (ngSubmit)="subscribe()">
              <input type="email" required [(ngModel)]="email" name="footerEmail" [placeholder]="'home.newsletterPlaceholder' | translate"
                     class="w-full min-w-0 rounded-full border border-border bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-primary focus:outline-none" />
              <button type="submit" class="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
                {{ 'home.newsletterCta' | translate }}
              </button>
            </form>
          }
        </div>
      </div>

      <div class="border-t border-border px-4 py-5 lg:px-6">
        <p class="text-center text-xs text-ink-faint">© {{ year }} {{ 'footer.copyright' | translate }}</p>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  readonly year = new Date().getFullYear();
  readonly categories: ProductCategory[] = PRODUCT_CATEGORIES;
  readonly subscribed = signal(false);
  email = '';

  readonly socials = [
    { name: 'Instagram', href: 'https://instagram.com', glyph: 'IG' },
    { name: 'X', href: 'https://x.com', glyph: 'X' },
    { name: 'Facebook', href: 'https://facebook.com', glyph: 'FB' },
    { name: 'YouTube', href: 'https://youtube.com', glyph: 'YT' },
  ];

  subscribe(): void {
    // No newsletter endpoint exists on the backend yet — this confirms
    // locally so the flow can be reviewed end-to-end; wire it to a real
    // POST once a subscription endpoint exists on a backend service.
    if (!this.email.trim()) return;
    this.subscribed.set(true);
  }
}
