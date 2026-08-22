import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LoadingComponent } from '../../shared/components/loading/loading.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { NotificationService } from '../../core/services/notification.service';
import { UserService } from '../../core/services/user.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationDTO, UserProfileDTO } from '../../core/models/misc.model';
import { AddressBookComponent } from './address-book/address-book.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule,
    LoadingComponent, EmptyStateComponent, AddressBookComponent, TranslatePipe,
  ],
  template: `
    <h1 class="title">{{ 'profile.title' | translate }}</h1>

    @if (loading()) {
      <app-loading label="Loading profile…"></app-loading>
    } @else {
      <div class="layout">
        <form [formGroup]="form" (ngSubmit)="save()" class="card">
          <h2>{{ 'profile.accountDetails' | translate }}</h2>
          <div class="row">
            <mat-form-field appearance="outline">
              <mat-label>First name</mat-label>
              <input matInput formControlName="firstName">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Last name</mat-label>
              <input matInput formControlName="lastName">
            </mat-form-field>
          </div>
          <mat-form-field appearance="outline">
            <mat-label>Email</mat-label>
            <input matInput formControlName="email" [readonly]="true">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Phone</mat-label>
            <input matInput formControlName="phone">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Address</mat-label>
            <textarea matInput formControlName="address" rows="2"></textarea>
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
            @if (saving()) { {{ 'common.saving' | translate }} } @else { {{ 'common.saveChanges' | translate }} }
          </button>
        </form>

        <div class="card">
          <app-address-book></app-address-book>
        </div>

        <div class="card">
          <h2>{{ 'profile.accountType' | translate }}</h2>
          <p class="roles-hint">
            Signed in as
            <span class="spec-chip" [class]="isAdmin() ? 'spec-chip--accent' : 'spec-chip--success'">
              {{ isAdmin() ? 'ADMIN' : 'CUSTOMER' }}
            </span>
          </p>
          <p class="roles-hint">Roles on this account's token:</p>
          <div class="roles-list">
            @for (role of roles(); track role) {
              <span class="spec-chip">{{ role }}</span>
            }
          </div>
          @if (!isAdmin()) {
            <p class="roles-note">
              Don't see the admin dashboard? This account needs the <code>ADMIN</code> realm role
              assigned in Keycloak (Users → this account → Role mapping), then sign out and back in.
            </p>
          }
        </div>

        <div class="card">
          <h2>Notifications</h2>
          @if (notifications().length === 0) {
            <app-empty-state icon="notifications_none" title="No notifications" description="Order updates will show up here."></app-empty-state>
          } @else {
            <div class="notif-list">
              @for (n of notifications(); track n.id) {
                <div class="notif" [class.unread]="!n.readFlag">
                  <mat-icon>notifications</mat-icon>
                  <div>
                    <strong>{{ n.title }}</strong>
                    <p>{{ n.message }}</p>
                    <span class="date">{{ n.createdAt | date: 'short' }}</span>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .title { font-family: var(--font-display); font-size: 26px; margin: 0 0 20px; }
    .layout { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; align-items: start; }
    @media (max-width: 768px) { .layout { grid-template-columns: 1fr; } }
    .card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: 24px; }
    .card h2 { font-family: var(--font-display); font-size: 16px; margin: 0 0 16px; }
    form { display: flex; flex-direction: column; }
    mat-form-field { width: 100%; }
    .row { display: flex; gap: 12px; }
    .row mat-form-field { flex: 1; }
    .notif-list { display: flex; flex-direction: column; gap: 10px; }
    .notif { display: flex; gap: 12px; padding: 12px; border-radius: var(--radius-sm); background: var(--color-bg); }
    .notif.unread { background: var(--color-primary-tint); }
    .notif mat-icon { color: var(--color-primary); }
    .notif p { margin: 2px 0; font-size: 13px; color: var(--color-ink-muted); }
    .notif .date { font-size: 11px; color: var(--color-ink-faint); }
    .roles-hint { font-size: 13px; color: var(--color-ink-muted); margin: 0 0 8px; }
    .roles-list { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
    .roles-note { font-size: 12px; color: var(--color-ink-faint); line-height: 1.5; }
    .roles-note code { background: var(--color-bg); padding: 1px 5px; border-radius: 4px; font-family: var(--font-mono); }
  `],
})
export class ProfileComponent implements OnInit {
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly notifications = signal<NotificationDTO[]>([]);
  readonly profile = signal<UserProfileDTO | null>(null);

  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly notificationService = inject(NotificationService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly auth = inject(AuthService);

  readonly isAdmin = this.auth.isAdmin;
  readonly roles = this.auth.roles;

  readonly form = this.fb.nonNullable.group({
    email: [{ value: '', disabled: true }],
    firstName: [''],
    lastName: [''],
    phone: [''],
    address: [''],
  });

 
  ngOnInit(): void {
    this.userService.me().subscribe({
      next: (profile) => {
          this.profile.set(profile);
          this.form.patchValue(profile);
          this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });

    this.notificationService.getMine().subscribe({
      next: (response) => {
        this.notifications.set(response.data.content);
      }
    }); 
   }

  save(): void {
    this.saving.set(true);
    const profile = this.profile();

if (!profile) {
  return;
}

this.userService.updateProfile({
  keycloakId: profile.keycloakId,
  ...this.form.getRawValue()}).subscribe({
      next: () => {
        this.saving.set(false);
        this.snackBar.open('Profile updated', 'Dismiss', { duration: 2500 });
      },
      error: () => this.saving.set(false),
    });
  }
}
