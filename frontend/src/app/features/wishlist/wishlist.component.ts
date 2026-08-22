import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading/loading.component';
import { CartService } from '../../core/services/cart.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { WishlistResponseDTO } from '../../core/models/misc.model';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-wishlist',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule, LoadingComponent, EmptyStateComponent, TranslatePipe],
  template: `
    <h1 class="title">{{ 'wishlist.title' | translate }}</h1>

    @if (loading()) {
      <app-loading [label]="'common.loading' | translate"></app-loading>
    } @else if (items().length === 0) {
      <app-empty-state icon="favorite_border" [title]="'wishlist.empty' | translate" [description]="'wishlist.emptyDesc' | translate">
        <a mat-flat-button color="primary" routerLink="/products">{{ 'cart.continueShopping' | translate }}</a>
      </app-empty-state>
    } @else {
      <div class="grid">
        @for (item of items(); track item.id) {
          <div class="card">
            <a [routerLink]="['/products', item.productId]" class="name">{{ item.productName }}</a>
            @if (item.hasVariants && item.variantId == null) {
              <span class="spec-chip">Choose an option</span>
            }
            <span class="mono price">{{ item.price | number: '1.2-2' }} MAD</span>
            <div class="actions">
              @if (needsVariantChoice(item)) {
                <a mat-stroked-button color="primary" [routerLink]="['/products', item.productId]">
                  <mat-icon>tune</mat-icon> View options
                </a>
              } @else {
                <button mat-flat-button color="primary" (click)="moveToCart(item)">
                  <mat-icon>shopping_bag</mat-icon> {{ 'product.addToCart' | translate }}
                </button>
              }
              <button mat-icon-button (click)="remove(item)" [attr.aria-label]="'cart.remove' | translate">
                <mat-icon>delete_outline</mat-icon>
              </button>
            </div>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .title { font-family: var(--font-display); font-size: 26px; margin: 0 0 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
    .card {
      display: flex; flex-direction: column; gap: 8px; padding: 16px; background: var(--color-surface);
      border: 1px solid var(--color-border); border-radius: var(--radius-md);
    }
    .name { font-weight: 600; color: var(--color-ink); text-decoration: none; }
    .price { font-size: 15px; font-weight: 600; }
    .actions { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
  `],
})
export class WishlistComponent implements OnInit {
  readonly loading = signal(true);
  readonly items = signal<WishlistResponseDTO[]>([]);

  constructor(
    private wishlistService: WishlistService,
    private cartService: CartService,
    private snackBar: MatSnackBar,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.wishlistService.getMine().subscribe({
      next: (items) => { this.items.set(items); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  /**
   * A wishlist entry saved without a specific variant on a product that
   * HAS variants can't be safely added to cart directly — we don't know
   * which variant the customer wants, and guessing (or defaulting to a
   * bare productId) reserves stock against the wrong inventory row.
   * Send them to the product page to choose instead.
   */
  needsVariantChoice(item: WishlistResponseDTO): boolean {
    return item.hasVariants && item.variantId == null;
  }

  moveToCart(item: WishlistResponseDTO): void {
    this.cartService.add({
      productId: item.productId,
      variantId: item.variantId,
      quantity: 1,
    }).subscribe(() => {
      this.snackBar.open(`${item.productName} added to cart`, 'View cart', { duration: 3000 });
    });
  }

  remove(item: WishlistResponseDTO): void {
    this.wishlistService.remove(item.id).subscribe(() => {
      this.items.update((list) => list.filter((i) => i.id !== item.id));
    });
  }
}
