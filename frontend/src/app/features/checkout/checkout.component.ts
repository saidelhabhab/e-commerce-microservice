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
import { AddressService } from '../../core/services/address.service';
import { CartItemDTO } from '../../core/models/cart.model';
import { ProductResponseDTO } from '../../core/models/product.model';
import { AddressDTO } from '../../core/models/address.model';
import { NotificationStore } from '../notifications/store/notification.store';
import { HttpErrorResponse } from '@angular/common/http';
import { extractStockErrors } from '../../core/interceptors/error.interceptor';
import { AddressFormComponent } from '../profile/address-book/address-form.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface EnrichedItem extends CartItemDTO {
  product?: ProductResponseDTO;
}

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule, LoadingComponent, EmptyStateComponent, AddressFormComponent, TranslatePipe],
  template: `
    <h1 class="title">{{ 'checkout.title' | translate }}</h1>

    @if (loading()) {
      <app-loading [label]="'common.loading' | translate"></app-loading>
    } @else if (items().length === 0) {
      <app-empty-state icon="shopping_bag" [title]="'cart.empty' | translate" description="Add items before checking out.">
        <a mat-flat-button color="primary" routerLink="/products">{{ 'cart.continueShopping' | translate }}</a>
      </app-empty-state>
    } @else {
      <div class="address-section">
        <h2 class="section-title">{{ 'checkout.shippingAddress' | translate }}</h2>

        @if (addressesLoading()) {
          <app-loading [label]="'common.loading' | translate"></app-loading>
        } @else if (showAddressForm()) {
          @if (addresses().length === 0) {
            <p class="hint">{{ 'checkout.noAddressYet' | translate }}</p>
          }
          <app-address-form
            [showCancel]="addresses().length > 0"
            (saved)="onAddressSaved($event)"
            (cancelled)="showAddressForm.set(false)">
          </app-address-form>
        } @else {
          <div class="address-options">
            @for (a of addresses(); track a.id) {
              <label class="address-option" [class.selected]="selectedAddressId() === a.id">
                <input
                  type="radio"
                  name="shippingAddress"
                  [checked]="selectedAddressId() === a.id"
                  (change)="selectedAddressId.set(a.id)">
                <div class="address-option-body">
                  <span class="address-option-name">
                    {{ a.fullName }}
                    @if (a.isDefault) { <span class="spec-chip spec-chip--success">Default</span> }
                  </span>
                  <span class="address-option-lines">
                    {{ a.addressLine1 }}@if (a.addressLine2) {, {{ a.addressLine2 }}}, {{ a.city }}, {{ a.state }} {{ a.postalCode }}, {{ a.country }}
                  </span>
                </div>
              </label>
            }
          </div>
          <button mat-button type="button" class="add-address-btn" (click)="showAddressForm.set(true)">
            <mat-icon>add</mat-icon> {{ 'checkout.addAddress' | translate }}
          </button>
        }
      </div>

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
          <div class="summary-row total"><span>{{ 'checkout.orderTotal' | translate }}</span><span class="mono">{{ total() | number: '1.2-2' }} MAD</span></div>
          <button mat-flat-button color="primary" class="place-btn" [disabled]="placing() || !canPlaceOrder()" (click)="placeOrder()">
            @if (placing()) { {{ 'checkout.placingOrder' | translate }} } @else { {{ 'checkout.placeOrder' | translate }} }
          </button>
          @if (!canPlaceOrder() && !placing()) {
            <p class="hint address-required-hint">{{ 'checkout.selectAddress' | translate }}</p>
          }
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
    .address-required-hint { color: #d32f2f; }

    .address-section {
      background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg);
      padding: 20px; margin-bottom: 24px;
    }
    .section-title { font-family: var(--font-display); font-size: 16px; margin: 0 0 14px; }
    .address-options { display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; }
    .address-option {
      display: flex; align-items: flex-start; gap: 10px; padding: 12px 14px;
      border: 1px solid var(--color-border); border-radius: var(--radius-md); cursor: pointer;
    }
    .address-option.selected { border-color: var(--color-primary); background: var(--color-primary-tint); }
    .address-option input[type="radio"] { margin-top: 3px; }
    .address-option-body { display: flex; flex-direction: column; gap: 4px; }
    .address-option-name { display: flex; align-items: center; gap: 8px; font-weight: 500; }
    .address-option-lines { font-size: 12.5px; color: var(--color-ink-muted); }
    .add-address-btn { align-self: flex-start; }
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

  readonly addressesLoading = signal(true);
  readonly addresses = signal<AddressDTO[]>([]);
  readonly selectedAddressId = signal<string | null>(null);
  // Forced open (with no way to cancel) when the customer has zero saved
  // addresses — see the requirement: "If no address exists, ask the
  // customer to create one."
  readonly showAddressForm = signal(false);

  readonly total = computed(() => this.items().reduce((sum, i) => sum + i.price * i.quantity, 0));
  readonly canPlaceOrder = computed(() => !!this.selectedAddressId());

  constructor(
    private cartService: CartService,
    private productService: ProductService,
    private orderService: OrderService,
    private addressService: AddressService,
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

    this.loadAddresses();
  }

  private loadAddresses(): void {
    this.addressesLoading.set(true);
    this.addressService.list().subscribe({
      next: (addresses) => {
        this.addresses.set(addresses);

        if (addresses.length === 0) {
          // Nothing saved yet — the only way forward is to add one.
          this.showAddressForm.set(true);
        } else {
          const preselected = addresses.find((a) => a.isDefault) ?? addresses[0];
          this.selectedAddressId.set(preselected.id);
          this.showAddressForm.set(false);
        }

        this.addressesLoading.set(false);
      },
      error: () => this.addressesLoading.set(false),
    });
  }

  onAddressSaved(address: AddressDTO): void {
    this.addresses.update((current) => [address, ...current.filter((a) => a.id !== address.id)]);
    this.selectedAddressId.set(address.id);
    this.showAddressForm.set(false);
  }

  placeOrder(): void {
    const addressId = this.selectedAddressId();
    if (!addressId) return;

    this.placing.set(true);
    this.stockErrors.set({});

    this.orderService.create({
      items: this.items().map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
      addressId,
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
