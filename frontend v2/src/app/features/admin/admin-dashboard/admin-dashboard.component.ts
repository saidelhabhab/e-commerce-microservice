import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { MiniChartComponent } from '../../../shared/components/mini-chart/mini-chart.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { InventoryService } from '../../../core/services/inventory.service';
import { OrderService } from '../../../core/services/order.service';
import { ProductService } from '../../../core/services/product.service';
import { ProductResponseDTO } from '../../../core/models/product.model';
import { DashboardSummary } from '../../../core/models/order.model';
import { InventoryResponseDTO } from '../../../core/models/misc.model';
import { NotificationStore } from '../../notifications/store/notification.store';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MiniChartComponent, LoadingComponent, EmptyStateComponent],
  template: `
    <div class="header">
      <h1 class="title">Overview</h1>
      <p class="subtitle">Last 14 days</p>
    </div>

    @if (loading()) {
      <app-loading label="Crunching the numbers…"></app-loading>
    } @else {
      <div class="stat-grid">
        <div class="stat-card">
          <mat-icon>today</mat-icon>
          <span class="value">{{ summary()?.todayOrders ?? 0 }}</span>
          <span class="label">Today's orders</span>
        </div>
        <div class="stat-card accent">
          <mat-icon>payments</mat-icon>
          <span class="value mono">{{ summary()?.todayRevenue ?? 0 | number: '1.2-2' }}</span>
          <span class="label">Today's revenue (MAD)</span>
        </div>
        <div class="stat-card">
          <mat-icon>receipt_long</mat-icon>
          <span class="value">{{ summary()?.totalOrders ?? 0 }}</span>
          <span class="label">Total orders</span>
        </div>
        <div class="stat-card accent">
          <mat-icon>account_balance_wallet</mat-icon>
          <span class="value mono">{{ summary()?.totalRevenue ?? 0 | number: '1.2-2' }}</span>
          <span class="label">Total revenue (MAD)</span>
        </div>
        <div class="stat-card">
          <mat-icon>inventory_2</mat-icon>
          <span class="value">{{ productCount() }}</span>
          <span class="label">Products</span>
        </div>
        <div class="stat-card" [class.warn]="lowStock().length > 0">
          <mat-icon>warning_amber</mat-icon>
          <span class="value">{{ lowStock().length }}</span>
          <span class="label">Low stock alerts</span>
        </div>
        <div class="stat-card" [class.warn]="notificationStore.unreadCount() > 0" routerLink="/admin/notifications" style="cursor: pointer;">
          <mat-icon>notifications</mat-icon>
          <span class="value">{{ notificationStore.unreadCount() }}</span>
          <span class="label">Unread notifications</span>
        </div>
        <div class="stat-card">
          <mat-icon>star</mat-icon>
          <span class="value">{{ platformAverageRating() | number: '1.1-1' }}</span>
          <span class="label">Average rating</span>
        </div>
        <div class="stat-card">
          <mat-icon>rate_review</mat-icon>
          <span class="value">{{ totalReviews() }}</span>
          <span class="label">Total reviews</span>
        </div>
      </div>

      <div class="panels">
        <div class="panel">
          <h2>Revenue</h2>
          <app-mini-chart [points]="revenuePoints()"></app-mini-chart>
        </div>
        <div class="panel">
          <h2>Orders</h2>
          <app-mini-chart [points]="orderPoints()"></app-mini-chart>
        </div>
      </div>

      <div class="panels">
        <div class="panel">
          <h2>Best sellers</h2>
          @if (!summary()?.topProducts?.length) {
            <app-empty-state icon="star_border" title="No sales yet" description="Best sellers will show up once orders come in."></app-empty-state>
          } @else {
            <div class="list">
              @for (p of summary()!.topProducts; track p.productId) {
                <div class="row">
                  <span class="name">{{ p.productName }}</span>
                  <span class="spec-chip">{{ p.quantitySold }} sold</span>
                  <span class="mono">{{ p.revenue | number: '1.2-2' }} MAD</span>
                </div>
              }
            </div>
          }
        </div>

        <div class="panel">
          <h2>Low stock alerts</h2>
          @if (lowStock().length === 0) {
            <app-empty-state icon="check_circle" title="All stocked up" description="No products are running low."></app-empty-state>
          } @else {
            <div class="list">
              @for (row of lowStock(); track row.id) {
                <div class="row">
                  <span class="name mono">{{ row.productId.slice(0, 8) }}</span>
                  <span class="spec-chip spec-chip--danger">{{ row.status }}</span>
                  <span class="mono">{{ row.effectiveStock }} left</span>
                </div>
              }
            </div>
          }
        </div>
      </div>

      <div class="panels">
        <div class="panel">
          <h2>Most reviewed products</h2>
          @if (mostReviewed().length === 0) {
            <app-empty-state icon="rate_review" title="No reviews yet" description="Reviewed products will show up here."></app-empty-state>
          } @else {
            <div class="list">
              @for (p of mostReviewed(); track p.productId) {
                <div class="row">
                  <span class="name">{{ p.name }}</span>
                  <span class="mono">★ {{ (p.averageRating ?? 0) | number: '1.1-1' }}</span>
                  <span class="spec-chip">{{ p.ratingCount }} reviews</span>
                </div>
              }
            </div>
          }
        </div>

        <div class="panel">
          <h2>Lowest rated products</h2>
          @if (lowestRated().length === 0) {
            <app-empty-state icon="sentiment_satisfied" title="Nothing to flag" description="No reviewed products are rated low right now."></app-empty-state>
          } @else {
            <div class="list">
              @for (p of lowestRated(); track p.productId) {
                <div class="row">
                  <span class="name">{{ p.name }}</span>
                  <span class="mono">★ {{ (p.averageRating ?? 0) | number: '1.1-1' }}</span>
                  <span class="spec-chip spec-chip--danger">{{ p.ratingCount }} reviews</span>
                </div>
              }
            </div>
          }
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h2>Latest orders</h2>
          <a routerLink="/admin/orders">View all →</a>
        </div>
        @if (!summary()?.recentOrders?.length) {
          <app-empty-state icon="receipt_long" title="No orders yet" description="Recent orders will appear here."></app-empty-state>
        } @else {
          <div class="list">
            @for (o of summary()!.recentOrders; track o.orderId) {
              <div class="row">
                <span class="name mono">{{ o.orderId.slice(0, 8) }}</span>
                <span class="spec-chip">{{ o.status }}</span>
                <span class="mono">{{ o.totalAmount | number: '1.2-2' }} MAD</span>
              </div>
            }
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .header { margin-bottom: 24px; }
    .title { font-family: var(--font-display); font-size: 24px; color: #fff; margin: 0; }
    .subtitle { color: #8B8F9B; font-size: 13px; margin: 2px 0 0; }

    .stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 14px; margin-bottom: 20px; }
    .stat-card {
      display: flex; flex-direction: column; gap: 4px; padding: 18px; border-radius: var(--radius-lg);
      background: var(--color-admin-surface); border: 1px solid var(--color-admin-border);
    }
    .stat-card mat-icon { color: var(--color-primary); }
    .stat-card.accent mat-icon { color: var(--color-accent); }
    .stat-card.warn { border-color: var(--color-danger); }
    .stat-card.warn mat-icon { color: var(--color-danger); }
    .value { font-family: var(--font-display); font-size: 24px; font-weight: 700; color: #fff; }
    .label { color: #9297A6; font-size: 12px; }

    .panels { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
    @media (max-width: 900px) { .panels { grid-template-columns: 1fr; } }

    .panel {
      background: var(--color-admin-surface); border: 1px solid var(--color-admin-border); border-radius: var(--radius-lg);
      padding: 20px; margin-bottom: 16px;
    }
    .panel h2 { font-family: var(--font-display); font-size: 15px; color: #fff; margin: 0 0 14px; }
    .panel-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
    .panel-header h2 { margin: 0; }
    .panel-header a { color: var(--color-primary); font-size: 13px; text-decoration: none; font-weight: 600; }

    .list { display: flex; flex-direction: column; gap: 8px; }
    .row {
      display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: var(--color-admin-bg);
      border-radius: var(--radius-sm); color: #E4E7EC; font-size: 13px;
    }
    .row .name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `],
})
export class AdminDashboardComponent implements OnInit {
  readonly loading = signal(true);
  readonly summary = signal<DashboardSummary | null>(null);
  readonly productCount = signal(0);
  readonly products = signal<ProductResponseDTO[]>([]);
  readonly inventoryRows = signal<InventoryResponseDTO[]>([]);

  readonly lowStock = computed(() =>
    this.inventoryRows().filter((r) => r.status === 'LOW_STOCK' || r.status === 'OUT_OF_STOCK'),
  );

  readonly revenuePoints = computed(() =>
    (this.summary()?.dailySeries ?? []).map((d) => ({ label: this.shortDate(d.date), value: d.revenue })),
  );

  readonly orderPoints = computed(() =>
    (this.summary()?.dailySeries ?? []).map((d) => ({ label: this.shortDate(d.date), value: d.orders })),
  );

  private readonly reviewedProducts = computed(() => this.products().filter((p) => (p.ratingCount ?? 0) > 0));

  readonly totalReviews = computed(() =>
    this.products().reduce((sum, p) => sum + (p.ratingCount ?? 0), 0),
  );

  // Weighted by each product's review count — a product with 200 reviews
  // should move the platform average more than one with 2, so this isn't
  // a plain mean of the per-product averages.
  readonly platformAverageRating = computed(() => {
    const reviewed = this.reviewedProducts();
    const totalReviews = this.totalReviews();
    if (totalReviews === 0) return 0;
    const weightedSum = reviewed.reduce((sum, p) => sum + (p.averageRating ?? 0) * (p.ratingCount ?? 0), 0);
    return weightedSum / totalReviews;
  });

  readonly mostReviewed = computed(() =>
    [...this.reviewedProducts()].sort((a, b) => (b.ratingCount ?? 0) - (a.ratingCount ?? 0)).slice(0, 5),
  );

  readonly lowestRated = computed(() =>
    [...this.reviewedProducts()].sort((a, b) => (a.averageRating ?? 0) - (b.averageRating ?? 0)).slice(0, 5),
  );

  constructor(
    private orderService: OrderService,
    private productService: ProductService,
    private inventoryService: InventoryService,
    public notificationStore: NotificationStore,
  ) {}

  ngOnInit(): void {
    this.orderService.getAdminSummary(14).subscribe({
      next: (res) => { this.summary.set(res.data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
    this.productService.getAll().subscribe((list) => {
      this.productCount.set(list.length);
      this.products.set(list);
    });
    this.inventoryService.getAll().subscribe((rows) => this.inventoryRows.set(rows));
    this.notificationStore.refreshCount();
  }

  private shortDate(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
}
