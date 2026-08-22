import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { OrderService } from '../../../core/services/order.service';
import { OrderResponseDTO } from '../../../core/models/order.model';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule, LoadingComponent, EmptyStateComponent, TranslatePipe],
  template: `
    <h1 class="title">{{ 'orders.title' | translate }}</h1>

    @if (loading()) {
      <app-loading [label]="'common.loading' | translate"></app-loading>
    } @else if (orders().length === 0) {
      <app-empty-state icon="receipt_long" [title]="'orders.empty' | translate" [description]="'orders.emptyDesc' | translate">
        <a mat-flat-button color="primary" routerLink="/products">{{ 'cart.continueShopping' | translate }}</a>
      </app-empty-state>
    } @else {
      <div class="list">
        @for (order of orders(); track order.orderId) {
          <a class="row" [routerLink]="['/orders', order.orderId]">
            <mat-icon>receipt_long</mat-icon>
            <div class="cols">
              <span class="mono id">{{ order.orderId }}</span>
              <span class="date">{{ order.createdAt | date: 'medium' }}</span>
            </div>
            <span class="spec-chip" [class]="statusClass(order.status)">{{ order.status }}</span>
            <span class="mono amount">{{ order.totalAmount | number: '1.2-2' }} MAD</span>
            <mat-icon class="chevron">chevron_right</mat-icon>
          </a>
        }
      </div>
    }
  `,
  styles: [`
    .title { font-family: var(--font-display); font-size: 26px; margin: 0 0 20px; }
    .list { display: flex; flex-direction: column; gap: 10px; }
    .row {
      display: flex; align-items: center; gap: 16px; padding: 16px; background: var(--color-surface);
      border: 1px solid var(--color-border); border-radius: var(--radius-md); text-decoration: none; color: var(--color-ink);
    }
    .row > mat-icon:first-child { color: var(--color-primary); }
    .cols { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
    .id { font-size: 13px; }
    .date { font-size: 12px; color: var(--color-ink-muted); }
    .amount { min-width: 100px; text-align: right; font-weight: 600; }
    .chevron { color: var(--color-ink-faint); }
  `],
})
export class OrderListComponent implements OnInit {
  readonly loading = signal(true);
  readonly orders = signal<OrderResponseDTO[]>([]);

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.orderService.getMine().subscribe({
      next: (res) => { this.orders.set(res.data ?? []); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  statusClass(status: string): string {
    if (['DELIVERED', 'PAID', 'CONFIRMED'].includes(status)) return 'spec-chip--success';
    if (['CANCELLED', 'FAILED'].includes(status)) return 'spec-chip--danger';
    return 'spec-chip--accent';
  }
}
