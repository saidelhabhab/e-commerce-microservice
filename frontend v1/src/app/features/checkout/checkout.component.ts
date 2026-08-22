import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading/loading.component';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { ProductService } from '../../core/services/product.service';
import { CartItemDTO } from '../../core/models/cart.model';
import { ProductResponseDTO } from '../../core/models/product.model';
import { NotificationStore } from '../notifications/store/notification.store';
import { HttpErrorResponse } from '@angular/common/http';
import { extractStockErrors } from '../../core/interceptors/error.interceptor';

interface EnrichedItem extends CartItemDTO {
  product?: ProductResponseDTO;
}

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule, LoadingComponent, EmptyStateComponent],
  template: `
    <h1 class="title">Checkout</h1>

    @if (loading()) {
      <app-loading label="Preparing your order…"></app-loading>
    } @else if (items().length === 0) {
      <app-empty-state icon="shopping_bag" title="Your cart is empty" description="Add items before checking out.">
        <a mat-flat-button color="primary" routerLink="/products">Browse products</a>
      </app-empty-state>
    } @else {
      <div class="layout">
        <div class="lines">
         @for (item of items(); track $index) {
            <div class="line" [class.line-error]="stockErrors()[lineKey(item.productId, item.variantId)]">
              <div class="line-main">
                <span class="name">{{ item.product?.name || 'Product' }}</span>
                <span class="mono qty">x{{ item.quantity }}</span>
                <span class="mono total">{{ item.price * item.quantity | number: '1.2-2' }} MAD</span>
              </div>
              @if (stockErrors()[lineKey(item.productId, item.variantId)]; as error) {
                <p class="line-error-msg">{{ error }}</p>
              }
            </div>
          }
        </div>

        <div class="summary">
          <div class="summary-row total"><span>Total due</span><span class="mono">{{ total() | number: '1.2-2' }} MAD</span></div>
          <button mat-flat-button color="primary" class="place-btn" [disabled]="placing()" (click)="placeOrder()">
            @if (placing()) { Placing order… } @else { Place order }
          </button>
          <p class="hint">Payment integration is out of scope here — placing the order reserves stock and creates it as CREATED.</p>
        </div>
      </div>
    }
  `,
  styles: [`
    .title { font-family: var(--font-display); font-size: 26px; margin: 0 0 20px; }
    .layout { display: grid; grid-template-columns: 1fr 320px; gap: 24px; align-items: start; }
    @media (max-width: 768px) { .layout { grid-template-columns: 1fr; } }
    .lines { display: flex; flex-direction: column; gap: 10px; }
    .line {
      padding: 12px 14px; background: var(--color-surface);
      border: 1px solid var(--color-border); border-radius: var(--radius-md);
    }
    .line-main { display: flex; align-items: center; gap: 12px; }
    .line-error { border-color: #d32f2f; background: rgba(211, 47, 47, 0.06); }
    .line-error-msg { margin: 6px 0 0; font-size: 12.5px; color: #d32f2f; }
    .name { flex: 1; font-weight: 500; }
    .summary {
      background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: 20px;
    }
    .summary-row.total { display: flex; justify-content: space-between; font-weight: 700; font-size: 16px; margin-bottom: 16px; }
    .place-btn { width: 100%; }
    .hint { font-size: 12px; color: var(--color-ink-faint); margin-top: 12px; }
  `],
})
export class CheckoutComponent implements OnInit {
  readonly loading = signal(true);
  readonly placing = signal(false);
  readonly items = signal<EnrichedItem[]>([]);
  // Keyed by `${productId}:${variantId ?? ''}` so the offending line can
  // show its own "Only 20 items are available." message instead of a
  // single generic toast the shopper has to guess the cause of.
  readonly stockErrors = signal<Record<string, string>>({});

  readonly total = computed(() => this.items().reduce((sum, i) => sum + i.price * i.quantity, 0));

  constructor(
    private cartService: CartService,
    private productService: ProductService,
    private orderService: OrderService,
    private snackBar: MatSnackBar,
    private router: Router,
    private notificationStore: NotificationStore,
  ) {}

  ngOnInit(): void {
    this.cartService.getCart().subscribe({
      next: (res) => {
        const cartItems = res.data?.items ?? [];
        if (cartItems.length === 0) { this.loading.set(false); return; }

        const lookups = cartItems.map((i) => this.productService.getById(i.productId).pipe(catchError(() => of(undefined))));
        forkJoin(lookups).subscribe((products) => {
          this.items.set(cartItems.map((item, idx) => ({ ...item, product: products[idx] })));
          this.loading.set(false);
        });
      },
      error: () => this.loading.set(false),
    });
  }

  placeOrder(): void {
    this.placing.set(true);
    this.stockErrors.set({});

    this.orderService.create({
      items: this.items().map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
    }).subscribe({
      next: (res) => {
        this.snackBar.open('Order placed!', 'Dismiss', { duration: 3000 });
        // The notification for this order is created asynchronously (order-
        // service publishes a Kafka event, notification-service consumes it),
        // so refreshing right here would almost always still show the old
        // count. A few seconds' delay gives that pipeline time to land; the
        // navbar's 30s interval will pick it up regardless if this is early.
        setTimeout(() => this.notificationStore.refreshCount(), 4000);
        this.clearCartThenNavigate(res.data.orderId);
      },
      error: (err: HttpErrorResponse) => {
        this.placing.set(false);

        // Insufficient-stock errors carry a per-line breakdown — surface
        // each one against the specific cart line it belongs to, so the
        // shopper sees "Only 20 items are available for Samsung Galaxy
        // S25." right where that line is, not just a generic toast (the
        // toast still shows too, via the global error interceptor).
        const lineErrors = extractStockErrors(err);
        if (lineErrors.length > 0) {
          const byLine: Record<string, string> = {};
          for (const e of lineErrors) {
            byLine[this.lineKey(e.productId, e.variantId ?? null)] = e.message;
          }
          this.stockErrors.set(byLine);
        }
      },
    });
  }

  public lineKey(productId: string, variantId: number | null | undefined): string {
    return `${productId}:${variantId ?? ''}`;
  }

  /**
   * Cart-service's /checkout requires the cart to still have items — it
   * flips status ACTIVE -> CHECKED_OUT and publishes a cart-checkout-events
   * Kafka message, both of which need the cart to be non-empty at that
   * moment. So checkout() must run first, while the lines are still
   * there. After that, we also remove every line individually — belt and
   * suspenders so the cart is guaranteed empty client-side even if the
   * checkout call above hiccups, since removal is idempotent either way.
   * Navigation happens regardless of either step's outcome so a slow or
   * failed cleanup never blocks the user from seeing their order.
   */
  private clearCartThenNavigate(orderId: string): void {

    this.cartService.checkout()
      .pipe(catchError((err) => {
        console.warn('Cart checkout call failed — order was already placed, continuing.', err);
        return of(null);
      }))
      .subscribe(() => {

        const removals = this.items().map(item =>
          this.cartService.remove({
            productId: item.productId,
            variantId: item.variantId
          }).pipe(
            catchError(err => {
              console.warn('Failed to remove cart item', err);
              return of(null);
            })
          )
        );

        const cleanup$ =
          removals.length > 0
            ? forkJoin(removals)
            : of([]);

        cleanup$.subscribe({
          next: () => {
            this.cartService.cart.set(null);
            this.router.navigate(['/orders', orderId]);
          }
        });
      });
  }
}
