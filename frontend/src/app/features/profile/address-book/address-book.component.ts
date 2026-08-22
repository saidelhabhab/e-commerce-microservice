import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { AddressService } from '../../../core/services/address.service';
import { I18nService } from '../../../core/services/i18n.service';
import { AddressDTO } from '../../../core/models/address.model';
import { AddressFormComponent } from './address-form.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-address-book',
  standalone: true,
  imports: [
    CommonModule, MatButtonModule, MatIconModule,
    LoadingComponent, EmptyStateComponent, AddressFormComponent, TranslatePipe,
  ],
  template: `
    <div class="address-book-header">
      <h2>{{ 'profile.savedAddresses' | translate }}</h2>
      @if (!showForm()) {
        <button mat-stroked-button color="primary" (click)="startAdd()">
          <mat-icon>add</mat-icon> {{ 'common.add' | translate }}
        </button>
      }
    </div>

    @if (loading()) {
      <app-loading [label]="i18n.t('common.loading')"></app-loading>
    } @else if (showForm()) {
      <app-address-form
        [address]="editingAddress()"
        (saved)="onSaved()"
        (cancelled)="closeForm()">
      </app-address-form>
    } @else if (addresses().length === 0) {
      <app-empty-state icon="location_off" [title]="i18n.t('address.noSaved')" [description]="i18n.t('address.noSavedDesc')"></app-empty-state>
    } @else {
      <div class="address-list">
        @for (a of addresses(); track a.id) {
          <div class="address-card" [class.is-default]="a.isDefault">
            <div class="address-card-main">
              <strong>{{ a.fullName }}</strong>
              @if (a.isDefault) {
                <span class="spec-chip spec-chip--success">Default</span>
              }
            </div>
            <p class="address-lines">
              {{ a.addressLine1 }}@if (a.addressLine2) {, {{ a.addressLine2 }}}<br>
              {{ a.city }}, {{ a.state }} {{ a.postalCode }}<br>
              {{ a.country }} · {{ a.phone }}
            </p>
            <div class="address-card-actions">
              @if (!a.isDefault) {
                <button mat-button (click)="makeDefault(a)">{{ 'address.setAsDefault' | translate }}</button>
              }
              <button mat-button (click)="startEdit(a)">{{ 'common.edit' | translate }}</button>
              <button mat-button color="warn" (click)="remove(a)">{{ 'common.delete' | translate }}</button>
            </div>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .address-book-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .address-book-header h2 { font-family: var(--font-display); font-size: 16px; margin: 0; }
    .address-list { display: flex; flex-direction: column; gap: 10px; }
    .address-card {
      padding: 14px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg);
    }
    .address-card.is-default { border-color: var(--color-primary); }
    .address-card-main { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
    .address-lines { font-size: 13px; color: var(--color-ink-muted); margin: 0 0 8px; line-height: 1.5; }
    .address-card-actions { display: flex; gap: 4px; }
  `],
})
export class AddressBookComponent implements OnInit {
  readonly loading = signal(true);
  readonly addresses = signal<AddressDTO[]>([]);
  readonly showForm = signal(false);
  readonly editingAddress = signal<AddressDTO | null>(null);

  private readonly addressService = inject(AddressService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  readonly i18n = inject(I18nService);

  ngOnInit(): void {
    this.refresh();
  }

  startAdd(): void {
    this.editingAddress.set(null);
    this.showForm.set(true);
  }

  startEdit(address: AddressDTO): void {
    this.editingAddress.set(address);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingAddress.set(null);
  }

  onSaved(): void {
    this.closeForm();
    this.refresh();
  }

  makeDefault(address: AddressDTO): void {
    this.addressService.setDefault(address.id).subscribe(() => {
      this.snackBar.open(this.i18n.t('address.defaultUpdated'), this.i18n.t('common.dismiss'), { duration: 2000 });
      this.refresh();
    });
  }

  remove(address: AddressDTO): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: this.i18n.t('address.deleteTitle'),
        message: `${this.i18n.t('address.deleteMessage')} ${address.fullName}?`,
        danger: true,
        confirmLabel: this.i18n.t('common.delete'),
      },
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.addressService.delete(address.id).subscribe(() => {
        this.snackBar.open(this.i18n.t('address.deleted'), this.i18n.t('common.dismiss'), { duration: 2000 });
        this.refresh();
      });
    });
  }

  private refresh(): void {
    this.loading.set(true);
    this.addressService.list().subscribe({
      next: (addresses) => {
        this.addresses.set(addresses);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
