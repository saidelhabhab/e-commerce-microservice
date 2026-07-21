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

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule, LoadingComponent],
  template: `
    @if (loading()) {

      <app-loading label="Loading product..."></app-loading>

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
              <p class="description">
                {{ p.description }}
              </p>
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
                  In stock
                </span>
              } @else {
                <span class="spec-chip spec-chip--danger">
                  Out of stock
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
                Add to cart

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
    private auth: AuthService,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.wishlistService.ensureLoaded();
    }

    const id = this.route.snapshot.paramMap.get('id')!;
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
}
