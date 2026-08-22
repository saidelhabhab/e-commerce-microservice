import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { OrderService } from '../../../core/services/order.service';
import { OrderResponseDTO } from '../../../core/models/order.model';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule, LoadingComponent, TranslatePipe],
  template: `
    <a routerLink="/orders" class="back">
      <mat-icon class="rtl-flip">arrow_back</mat-icon>
      {{ 'common.back' | translate }}
    </a>

    @if (loading()) {

      <app-loading [label]="'common.loading' | translate"></app-loading>

    } @else {

      @if (order(); as o) {

        <div class="header">
          <h1>
            {{ 'orders.orderNumber' | translate }} <span class="mono">{{ o.orderId }}</span>
          </h1>

          <span class="spec-chip" [class]="statusClass(o.status)">
            {{ o.status }}
          </span>
        </div>

        <p class="date">
          Placed {{ o.createdAt | date:'medium' }}
        </p>

        @if (o.shippingAddressLine1) {
          <div class="shipping">
            <h2 class="section-title">{{ 'orders.shippedTo' | translate }}</h2>
            <p class="shipping-lines">
              {{ o.shippingFullName }}<br>
              {{ o.shippingAddressLine1 }}@if (o.shippingAddressLine2) {, {{ o.shippingAddressLine2 }}}<br>
              {{ o.shippingCity }}, {{ o.shippingState }} {{ o.shippingPostalCode }}<br>
              {{ o.shippingCountry }} · {{ o.shippingPhone }}
            </p>
          </div>
        }

        <div class="items">

         @for (item of o.items; track $index) {

            <div class="item-row">

              <a
                class="mono"
                [routerLink]="['/products', item.productId]">
                {{ item.productId }}
              </a>

              @if (item.variantId) {
                <span class="spec-chip">
                  Variant #{{ item.variantId }}
                </span>
              }

              <span class="mono qty">
                x{{ item.quantity }}
              </span>

            </div>

          }

        </div>

        <div class="total-row">
          <span>Total</span>
          <span class="mono">
            {{ o.totalAmount | number:'1.2-2' }} MAD
          </span>
        </div>

      } @else {

        <p>Order not found.</p>

      }

    }
  `,
  styles: [`
    .back { display: inline-flex; align-items: center; gap: 4px; color: var(--color-ink-muted); text-decoration: none; font-size: 14px; margin-bottom: 20px; }
    .header { display: flex; align-items: center; gap: 12px; }
    h1 { font-family: var(--font-display); font-size: 22px; margin: 0; }
    .date { color: var(--color-ink-muted); font-size: 13px; margin: 4px 0 24px; }
    .shipping {
      background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-md);
      padding: 14px 16px; margin-bottom: 20px;
    }
    .section-title { font-family: var(--font-display); font-size: 14px; margin: 0 0 8px; }
    .shipping-lines { font-size: 13px; color: var(--color-ink-muted); margin: 0; line-height: 1.6; }
    .items { display: flex; flex-direction: column; gap: 8px; margin-bottom: 20px; }
    .item-row {
      display: flex; align-items: center; gap: 12px; padding: 12px 14px; background: var(--color-surface);
      border: 1px solid var(--color-border); border-radius: var(--radius-md);
    }
    .item-row .qty { margin-left: auto; }
    .total-row {
      display: flex; justify-content: space-between; font-weight: 700; font-size: 16px; padding-top: 12px;
      border-top: 1px solid var(--color-border);
    }
  `],
})
export class OrderDetailComponent implements OnInit {
  readonly loading = signal(true);
  readonly order = signal<OrderResponseDTO | null>(null);

  constructor(private route: ActivatedRoute, private orderService: OrderService) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.orderService.getById(id).subscribe({
      next: (res) => { this.order.set(res.data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  statusClass(status: string): string {
    if (['DELIVERED', 'PAID', 'CONFIRMED'].includes(status)) return 'spec-chip--success';
    if (['CANCELLED', 'FAILED'].includes(status)) return 'spec-chip--danger';
    return 'spec-chip--accent';
  }
}
