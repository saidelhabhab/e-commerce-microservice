import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';

import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { InventoryService } from '../../../core/services/inventory.service';
import { InventoryResponseDTO } from '../../../core/models/misc.model';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-inventory-management',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    LoadingComponent,
    TranslatePipe,
  ],
  template: `
    <div class="header">
      <h1>{{ 'admin.inventory.title' | translate }}</h1>
    </div>

    <form [formGroup]="form" (ngSubmit)="addStock()" class="panel">
      <h2>{{ 'admin.inventory.addStock' | translate }}</h2>

      <div class="row">
        <mat-form-field appearance="outline">
          <mat-label>{{ 'admin.inventory.productId' | translate }}</mat-label>
          <input matInput formControlName="productId" required />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>{{ 'admin.inventory.variantIdOptional' | translate }}</mat-label>
          <input matInput type="number" formControlName="variantId" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>{{ 'admin.inventory.quantity' | translate }}</mat-label>
          <input matInput type="number" formControlName="quantity" required />
        </mat-form-field>

        <button
          mat-flat-button
          color="primary"
          type="submit"
          [disabled]="form.invalid || saving()"
        >
          @if (saving()) {
            {{ 'admin.inventory.adding' | translate }}
          } @else {
            <mat-icon>add</mat-icon>
            {{ 'admin.inventory.addStock' | translate }}
          }
        </button>
      </div>
    </form>

    @if (loading()) {
      <app-loading [label]="'common.loading' | translate"></app-loading>
    } @else {

      <table mat-table [dataSource]="rows()" class="table">

        <ng-container matColumnDef="productId">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.inventory.colProduct' | translate }}</th>
          <td mat-cell *matCellDef="let r" class="mono">
            {{ r.productId }}
          </td>
        </ng-container>

        <ng-container matColumnDef="variantId">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.inventory.colVariant' | translate }}</th>
          <td mat-cell *matCellDef="let r" class="mono">
            {{ r.variantId ?? '—' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="available">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.inventory.colAvailable' | translate }}</th>
          <td mat-cell *matCellDef="let r" class="mono">
            {{ r.quantityAvailable }}
          </td>
        </ng-container>

        <ng-container matColumnDef="reserved">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.inventory.colReserved' | translate }}</th>
          <td mat-cell *matCellDef="let r" class="mono">
            {{ r.quantityReserved }}
          </td>
        </ng-container>

        <ng-container matColumnDef="effective">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.inventory.colEffective' | translate }}</th>
          <td mat-cell *matCellDef="let r" class="mono">
            {{ r.effectiveStock }}
          </td>
        </ng-container>

        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.inventory.colStatus' | translate }}</th>
          <td mat-cell *matCellDef="let r">
            <span class="spec-chip" [class]="statusClass(r.status)">
              {{ r.status }}
            </span>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="columns"></tr>
        <tr mat-row *matRowDef="let row; columns: columns"></tr>

      </table>
    }
  `,
  styles: [`
    .header {
      margin-bottom: 20px;
    }

    h1 {
      font-family: var(--font-display);
      font-size: 24px;
      color: var(--color-admin-ink);
      margin: 0;
    }

    .panel {
      background: var(--color-admin-surface);
      border: 1px solid var(--color-admin-border);
      border-radius: var(--radius-lg);
      padding: 20px;
      margin-bottom: 20px;
    }

    .panel h2 {
      font-family: var(--font-display);
      font-size: 16px;
      color: var(--color-admin-ink);
      margin: 0 0 16px;
    }

    .row {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      flex-wrap: wrap;
    }

    .row mat-form-field {
      flex: 1;
      min-width: 160px;
    }

    .table {
      width: 100%;
      background: var(--color-admin-surface);
      border-radius: var(--radius-lg);
      overflow: hidden;
    }

    ::ng-deep .table .mat-mdc-header-cell {
      color: var(--color-admin-ink-muted);
      border-color: var(--color-admin-border);
    }

    ::ng-deep .table .mat-mdc-cell {
      color: var(--color-admin-ink);
      border-color: var(--color-admin-border);
    }
  `]
})
export class InventoryManagementComponent implements OnInit {

  private readonly fb = inject(FormBuilder);
  private readonly inventoryService = inject(InventoryService);
  private readonly snackBar = inject(MatSnackBar);

  readonly columns = [
    'productId',
    'variantId',
    'available',
    'reserved',
    'effective',
    'status'
  ];

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly rows = signal<InventoryResponseDTO[]>([]);

  readonly form = this.fb.nonNullable.group({
    productId: ['', Validators.required],
    variantId: [null as number | null],
    quantity: [0, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);

    this.inventoryService.getAll().subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  addStock(): void {
    if (this.form.invalid) {
      return;
    }

    this.saving.set(true);

    const { productId, variantId, quantity } = this.form.getRawValue();

    this.inventoryService
      .addStock({
        productId,
        variantId: variantId ?? undefined,
        quantity,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);

          this.snackBar.open('Stock added', 'Dismiss', {
            duration: 2500,
          });

          this.form.reset({
            productId: '',
            variantId: null,
            quantity: 0,
          });

          this.load();
        },
        error: () => {
          this.saving.set(false);
        },
      });
  }

  statusClass(status: string): string {
    switch (status) {
      case 'AVAILABLE':
        return 'spec-chip--success';

      case 'OUT_OF_STOCK':
        return 'spec-chip--danger';

      default:
        return 'spec-chip--accent';
    }
  }
}