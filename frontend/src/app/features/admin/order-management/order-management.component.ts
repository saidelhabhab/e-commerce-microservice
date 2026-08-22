import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { OrderService } from '../../../core/services/order.service';
import { OrderResponseDTO, OrderStatus } from '../../../core/models/order.model';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-order-management',
  standalone: true,
  imports: [CommonModule, MatTableModule, MatButtonModule, MatIconModule, LoadingComponent, TranslatePipe],
  template: `
    <div class="header"><h1>{{ 'admin.orders.title' | translate }}</h1></div>

    @if (loading()) {
      <app-loading [label]="'common.loading' | translate"></app-loading>
    } @else {
      <table mat-table [dataSource]="orders()" class="table">
        <ng-container matColumnDef="id">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.orders.colOrder' | translate }}</th>
          <td mat-cell *matCellDef="let o" class="mono">{{ o.orderId.slice(0, 8) }}</td>
        </ng-container>
        <ng-container matColumnDef="customer">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.orders.colCustomer' | translate }}</th>
          <td mat-cell *matCellDef="let o" class="mono">{{ o.customerId.slice(0, 8) }}</td>
        </ng-container>
        <ng-container matColumnDef="total">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.orders.colTotal' | translate }}</th>
          <td mat-cell *matCellDef="let o" class="mono">{{ o.totalAmount | number: '1.2-2' }} MAD</td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.orders.colStatus' | translate }}</th>
          <td mat-cell *matCellDef="let o"><span class="spec-chip" [class]="statusClass(o.status)">{{ o.status }}</span></td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let o" class="actions">
            @if (o.status === 'CREATED' || o.status === 'RESERVED') {
              <button mat-button color="primary" (click)="act(o, 'confirm')">{{ 'admin.orders.confirm' | translate }}</button>
            }
            @if (o.status === 'CONFIRMED' || o.status === 'PAID') {
              <button mat-button color="primary" (click)="act(o, 'ship')">{{ 'admin.orders.ship' | translate }}</button>
            }
            @if (o.status === 'SHIPPED') {
              <button mat-button color="primary" (click)="act(o, 'deliver')">{{ 'admin.orders.deliver' | translate }}</button>
            }
            @if (!['DELIVERED', 'CANCELLED', 'FAILED'].includes(o.status)) {
              <button mat-button color="warn" (click)="act(o, 'cancel')">{{ 'admin.orders.cancel' | translate }}</button>
            }
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="columns"></tr>
        <tr mat-row *matRowDef="let row; columns: columns;"></tr>
      </table>
    }
  `,
  styles: [`
    .header { margin-bottom: 20px; }
    h1 { font-family: var(--font-display); font-size: 24px; color: var(--color-admin-ink); margin: 0; }
    .table { width: 100%; background: var(--color-admin-surface); border-radius: var(--radius-lg); overflow: hidden; }
    ::ng-deep .table .mat-mdc-header-cell { color: var(--color-admin-ink-muted); border-color: var(--color-admin-border); }
    ::ng-deep .table .mat-mdc-cell { color: var(--color-admin-ink); border-color: var(--color-admin-border); }
    .actions { display: flex; gap: 4px; }
  `],
})
export class OrderManagementComponent implements OnInit {
  readonly columns = ['id', 'customer', 'total', 'status', 'actions'];
  readonly loading = signal(true);
  readonly orders = signal<OrderResponseDTO[]>([]);

  constructor(private orderService: OrderService, private snackBar: MatSnackBar) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.orderService.getAll().subscribe({
      next: (res) => { this.orders.set(res.data ?? []); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  act(order: OrderResponseDTO, action: 'confirm' | 'cancel' | 'ship' | 'deliver'): void {
    const call = {
      confirm: this.orderService.confirm(order.orderId),
      cancel: this.orderService.cancel(order.orderId),
      ship: this.orderService.ship(order.orderId),
      deliver: this.orderService.deliver(order.orderId),
    }[action];

    call.subscribe(() => {
      this.snackBar.open(`Order ${action}ed`, 'Dismiss', { duration: 2500 });
      this.load();
    });
  }

  statusClass(status: OrderStatus): string {
    if (['DELIVERED', 'PAID', 'CONFIRMED'].includes(status)) return 'spec-chip--success';
    if (['CANCELLED', 'FAILED'].includes(status)) return 'spec-chip--danger';
    return 'spec-chip--accent';
  }
}
