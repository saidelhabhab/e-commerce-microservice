import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading/loading.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { CartService } from '../../core/services/cart.service';
import { ProductService } from '../../core/services/product.service';
import { CartDTO, CartItemDTO } from '../../core/models/cart.model';
import { ProductResponseDTO } from '../../core/models/product.model';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface EnrichedItem extends CartItemDTO {
  product?: ProductResponseDTO;
}

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule, LoadingComponent, EmptyStateComponent, TranslatePipe],
  template: `
    <h1 class="title">{{ 'cart.title' | translate }}</h1>

    @if (loading()) {
      <app-loading [label]="'common.loading' | translate"></app-loading>
    } @else if (items().length === 0) {
      <app-empty-state icon="shopping_bag" [title]="'cart.empty' | translate" [description]="'cart.emptyDesc' | translate">
        <a mat-flat-button color="primary" routerLink="/products">{{ 'cart.continueShopping' | translate }}</a>
      </app-empty-state>
    } @else {
      <div class="layout">
        <div class="lines">
          @for (item of items(); track $index) {
            <div class="line">
              <div class="thumb">
                @if (item.product?.imageUrl) {
                  <img [src]="item.product?.imageUrl" [alt]="item.product?.name">
                } @else {
                  <mat-icon>image</mat-icon>
                }
              </div>
              <div class="details">
                <a [routerLink]="['/products', item.productId]" class="name">{{ item.product?.name || 'Product' }}</a>
                @if (item.variantId) { <span class="spec-chip">Variant #{{ item.variantId }}</span> }
                <span class="mono unit-price">{{ item.price | number: '1.2-2' }} MAD each</span>
              </div>
              <div class="qty">
                <button mat-icon-button (click)="updateQty(item, item.quantity - 1)" [disabled]="item.quantity <= 1">
                  <mat-icon>remove</mat-icon>
                </button>
                <span class="mono">{{ item.quantity }}</span>
                <button mat-icon-button (click)="updateQty(item, item.quantity + 1)" [disabled]="item.quantity >= availableFor(item)">
                  <mat-icon>add</mat-icon>
                </button>
              </div>
              @if (availableFor(item) <= item.quantity) {
                <span class="stock-hint">Max available: {{ availableFor(item) }}</span>
              }
              <span class="mono line-total">{{ item.price * item.quantity | number: '1.2-2' }} MAD</span>
              <button mat-icon-button (click)="removeItem(item)" [attr.aria-label]="'cart.remove' | translate">
                <mat-icon>delete_outline</mat-icon>
              </button>
            </div>
          }
        </div>

        <div class="summary">
          <h2>{{ 'cart.summary' | translate }}</h2>
          <div class="summary-row"><span>{{ 'cart.subtotal' | translate }}</span><span class="mono">{{ total() | number: '1.2-2' }} MAD</span></div>
          <div class="summary-row total"><span>{{ 'checkout.orderTotal' | translate }}</span><span class="mono">{{ total() | number: '1.2-2' }} MAD</span></div>
          <a mat-flat-button color="primary" routerLink="/checkout" class="checkout-btn">{{ 'cart.checkout' | translate }}</a>
        </div>
      </div>
    }
  `,
  styles: [`
    .title { font-family: var(--font-display); font-size: 26px; margin: 0 0 20px; }
    .layout { display: grid; grid-template-columns: 1fr 320px; gap: 24px; align-items: start; }
    @media (max-width: 768px) { .layout { grid-template-columns: 1fr; } }
    .lines { display: flex; flex-direction: column; gap: 12px; }
    .line {
      display: flex; align-items: center; gap: 16px; padding: 14px; background: var(--color-surface);
      border: 1px solid var(--color-border); border-radius: var(--radius-md);
    }
    .thumb {
      width: 64px; height: 64px; border-radius: var(--radius-sm); background: var(--color-bg);
      display: flex; align-items: center; justify-content: center; flex-shrink: 0; overflow: hidden;
    }
    .thumb img { width: 100%; height: 100%; object-fit: cover; }
    .details { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 0; }
    .name { font-weight: 600; color: var(--color-ink); text-decoration: none; }
    .unit-price { font-size: 12px; color: var(--color-ink-muted); }
    .qty { display: flex; align-items: center; gap: 4px; }
    .stock-hint { font-size: 11px; color: #d32f2f; white-space: nowrap; }
    .line-total { min-width: 90px; text-align: right; font-weight: 600; }
    .summary {
      background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg);
      padding: 20px; position: sticky; top: 20px;
    }
    .summary h2 { font-family: var(--font-display); font-size: 16px; margin: 0 0 16px; }
    .summary-row { display: flex; justify-content: space-between; padding: 8px 0; color: var(--color-ink-muted); }
    .summary-row.total { color: var(--color-ink); font-weight: 700; border-top: 1px solid var(--color-border); margin-top: 4px; }
    .checkout-btn { width: 100%; margin-top: 16px; }
  `],
})
export class CartComponent implements OnInit {
  readonly loading = signal(true);
  readonly cart = signal<CartDTO | null>(null);
  readonly items = signal<EnrichedItem[]>([]);

  readonly total = computed(() =>
    this.items().reduce((sum, i) => sum + i.price * i.quantity, 0),
  );

  constructor(
    private cartService: CartService,
    private productService: ProductService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {

  this.loading.set(true);

  this.cartService.getCart().subscribe({

    next: (response) => {

      this.cart.set(response.data);

      this.enrich(response.data?.items ?? []);

    },

    error: err => {

      console.error(err);

      this.loading.set(false);

    }

  });

}

  private enrich(items: CartItemDTO[]): void {

    if (!items || items.length === 0) {
      this.items.set([]);
      this.loading.set(false);
      return;
    }

    const requests = items.map(item =>
      this.productService.getById(item.productId).pipe(
        catchError(error => {
        //  console.error('Error loading product', error);

          return of(null);
        })
      )
    );

    forkJoin(requests).subscribe({

      next: (products) => {

        const enriched: EnrichedItem[] = items.map((item, index) => ({

          ...item,

          product: products[index] ?? undefined

        }));

       // console.log("Cart =>", items);
       // console.log("Products =>", products);
      //  console.log("Enriched =>", enriched);

        this.items.set([...enriched]);

        this.loading.set(false);

      },

      error: err => {

        console.error(err);

        this.loading.set(false);

      }

    });

  }

  updateQty(item: EnrichedItem, quantity: number): void {
    if (quantity < 1) return;

    // Client-side cap for UX only — the backend still independently
    // rejects any quantity above what's actually reservable, so bypassing
    // this (e.g. via devtools) can never oversell.
    const cap = this.availableFor(item);
    if (quantity > cap) quantity = cap;
    if (quantity < 1) return;

    this.cartService.updateQuantity({
      productId: item.productId, variantId: item.variantId, quantity,
    }).subscribe((res) => this.enrich(res.data?.items ?? []));
  }

  /** Sellable quantity for this line, mirrored from inventory-service via
   * Product/Variant.quantity. Falls back to a permissive default while the
   * product hasn't loaded yet, so the stepper isn't stuck at 0 during the
   * brief window before enrich() resolves. */
  availableFor(item: EnrichedItem): number {
    if (!item.product) return item.quantity;
    if (item.variantId != null) {
      const variant = item.product.variants?.find(v => v.id === item.variantId);
      return variant?.quantity ?? 0;
    }
    return item.product.quantity ?? 0;
  }

  removeItem(item: EnrichedItem): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Remove item', message: `Remove ${item.product?.name || 'this item'} from your cart?`, danger: true, confirmLabel: 'Remove' },
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.cartService.remove({ productId: item.productId, variantId: item.variantId })
        .subscribe((res) => {
          this.enrich(res.data?.items ?? []);
          this.snackBar.open('Item removed', 'Dismiss', { duration: 2000 });
        });
    });
  }
}
