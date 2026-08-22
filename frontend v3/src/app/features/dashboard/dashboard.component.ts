import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { OrderService } from '../../core/services/order.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { AuthService } from '../../core/services/auth.service';
import { OrderResponseDTO } from '../../core/models/order.model';
import { NotificationStore } from '../notifications/store/notification.store';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, MatCardModule, MatButtonModule, MatIconModule],
  template: `
    <h1 class="title">Welcome back{{ firstName() ? ', ' + firstName() : '' }}</h1>
    <p class="subtitle">Here's a quick look at your account.</p>

    <div class="grid">
      <mat-card>
        <mat-icon>receipt_long</mat-icon>
        <span class="stat">{{ orderCount() }}</span>
        <span class="label">Orders placed</span>
        <a mat-button color="primary" routerLink="/orders">View orders</a>
      </mat-card>

      <mat-card>
        <mat-icon>favorite</mat-icon>
        <span class="stat">{{ wishlistCount() }}</span>
        <span class="label">Items wishlisted</span>
        <a mat-button color="primary" routerLink="/wishlist">View wishlist</a>
      </mat-card>

      <mat-card>
        <mat-icon>notifications</mat-icon>
        <span class="stat">{{ notificationStore.unreadCount() }}</span>
        <span class="label">Unread notifications</span>
        <a mat-button color="primary" routerLink="/notifications">View notifications</a>
      </mat-card>

      <mat-card>
        <mat-icon>storefront</mat-icon>
        <span class="stat">&nbsp;</span>
        <span class="label">Keep exploring</span>
        <a mat-button color="primary" routerLink="/products">Browse products</a>
      </mat-card>
    </div>

    @if (recentOrders().length) {
      <h2 class="section-title">Recent orders</h2>
      <div class="recent-list">
        @for (order of recentOrders(); track order.orderId) {
          <a class="recent-row" [routerLink]="['/orders', order.orderId]">
            <span class="mono">{{ order.orderId.slice(0, 8) }}</span>
            <span class="spec-chip">{{ order.status }}</span>
            <span class="mono price">{{ order.totalAmount | number: '1.2-2' }} MAD</span>
          </a>
        }
      </div>
    }
  `,
  styles: [`
    .title { font-family: var(--font-display); font-size: 28px; margin: 0 0 4px; }
    .subtitle { color: var(--color-ink-muted); margin: 0 0 24px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
    mat-card {
      display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 20px;
      border-radius: var(--radius-lg) !important; border: 1px solid var(--color-border); box-shadow: none !important;
    }
    mat-icon { color: var(--color-primary); margin-bottom: 8px; }
    .stat { font-family: var(--font-display); font-size: 26px; font-weight: 700; }
    .label { color: var(--color-ink-muted); font-size: 13px; margin-bottom: 8px; }
    .section-title { font-family: var(--font-display); margin: 32px 0 12px; font-size: 18px; }
    .recent-list { display: flex; flex-direction: column; gap: 8px; }
    .recent-row {
      display: flex; align-items: center; gap: 16px; padding: 14px 16px; background: var(--color-surface);
      border: 1px solid var(--color-border); border-radius: var(--radius-md); text-decoration: none; color: var(--color-ink);
    }
    .price { margin-left: auto; }
  `],
})
export class DashboardComponent implements OnInit {
  readonly orderCount = signal(0);
  readonly wishlistCount = signal(0);
  readonly recentOrders = signal<OrderResponseDTO[]>([]);

  readonly firstName = () => this.auth.identity()?.firstName;

  constructor(
    private auth: AuthService,
    private orderService: OrderService,
    private wishlistService: WishlistService,
    public notificationStore: NotificationStore,
  ) {}

  ngOnInit(): void {
    this.orderService.getMine().subscribe((res) => {
      const orders = res.data ?? [];
      this.orderCount.set(orders.length);
      this.recentOrders.set(orders.slice(0, 5));
    });

    this.wishlistService.getMine().subscribe((items) => this.wishlistCount.set(items.length));
    // The navbar already loads this on login, but the dashboard can be the
    // first page a deep-linked visit hits before the navbar's constructor
    // has resolved anything, so it refreshes on its own too.
    this.notificationStore.refreshCount();
  }
}
