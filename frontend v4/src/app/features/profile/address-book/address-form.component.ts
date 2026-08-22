import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AddressService } from '../../../core/services/address.service';
import { AddressDTO } from '../../../core/models/address.model';

// Shared by the Profile "Saved addresses" section and the checkout
// "add a new address" flow, so the 8-field form + validation only exists
// once.
@Component({
  selector: 'app-address-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatCheckboxModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="address-form">
      <div class="row">
        <mat-form-field appearance="outline">
          <mat-label>Full name</mat-label>
          <input matInput formControlName="fullName">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Phone</mat-label>
          <input matInput formControlName="phone">
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline">
        <mat-label>Address line 1</mat-label>
        <input matInput formControlName="addressLine1">
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Address line 2 (optional)</mat-label>
        <input matInput formControlName="addressLine2">
      </mat-form-field>
      <div class="row">
        <mat-form-field appearance="outline">
          <mat-label>City</mat-label>
          <input matInput formControlName="city">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>State / Region</mat-label>
          <input matInput formControlName="state">
        </mat-form-field>
      </div>
      <div class="row">
        <mat-form-field appearance="outline">
          <mat-label>Postal code</mat-label>
          <input matInput formControlName="postalCode">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Country</mat-label>
          <input matInput formControlName="country">
        </mat-form-field>
      </div>
      <mat-checkbox formControlName="isDefault">Set as default shipping address</mat-checkbox>
      <div class="form-actions">
        @if (showCancel) {
          <button mat-button type="button" (click)="cancel()">Cancel</button>
        }
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
          @if (saving()) { Saving… } @else { {{ address ? 'Save changes' : 'Add address' }} }
        </button>
      </div>
    </form>
  `,
  styles: [`
    .address-form { display: flex; flex-direction: column; gap: 4px; }
    mat-form-field { width: 100%; }
    .row { display: flex; gap: 12px; }
    .row mat-form-field { flex: 1; }
    mat-checkbox { margin: 4px 0 12px; }
    .form-actions { display: flex; justify-content: flex-end; gap: 8px; }
  `],
})
export class AddressFormComponent implements OnChanges {
  // Presence of this input switches the component between create and edit
  // mode: set -> PUT /addresses/{id}, unset -> POST /addresses.
  @Input() address: AddressDTO | null = null;
  // Hidden by checkout when the customer has zero addresses — there's
  // nothing meaningful to cancel back to when one is required to proceed.
  @Input() showCancel = true;
  @Output() saved = new EventEmitter<AddressDTO>();
  @Output() cancelled = new EventEmitter<void>();

  readonly saving = signal(false);

  private readonly fb = inject(FormBuilder);
  private readonly addressService = inject(AddressService);
  private readonly snackBar = inject(MatSnackBar);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    phone: ['', Validators.required],
    addressLine1: ['', Validators.required],
    addressLine2: [''],
    city: ['', Validators.required],
    state: ['', Validators.required],
    postalCode: ['', Validators.required],
    country: ['', Validators.required],
    isDefault: [false],
  });

  ngOnChanges(): void {
    if (this.address) {
      this.form.patchValue(this.address);
    } else {
      this.form.reset({
        fullName: '', phone: '', addressLine1: '', addressLine2: '',
        city: '', state: '', postalCode: '', country: '', isDefault: false,
      });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const dto = this.form.getRawValue();

    const request$ = this.address
      ? this.addressService.update(this.address.id, dto)
      : this.addressService.create(dto);

    request$.subscribe({
      next: (result) => {
        this.saving.set(false);
        this.snackBar.open(this.address ? 'Address updated' : 'Address added', 'Dismiss', { duration: 2500 });
        this.saved.emit(result);
      },
      error: () => this.saving.set(false),
    });
  }

  cancel(): void {
    this.cancelled.emit();
  }
}
