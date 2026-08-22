import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { UserService } from '../../../core/services/user.service';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, TranslatePipe,
  ],
  template: `
    <div class="auth-shell">
      <div class="card">
        <span class="brand-mark"></span>
        <h1>{{ 'auth.registerTitle' | translate }}</h1>
        <p>{{ 'auth.registerNotice' | translate }}</p>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline">
            <mat-label>{{ 'auth.username' | translate }}</mat-label>
            <input matInput formControlName="username" required>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>{{ 'auth.email' | translate }}</mat-label>
            <input matInput type="email" formControlName="email" required>
          </mat-form-field>

          <div class="row">
            <mat-form-field appearance="outline">
              <mat-label>{{ 'auth.firstName' | translate }}</mat-label>
              <input matInput formControlName="firstName" required>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>{{ 'auth.lastName' | translate }}</mat-label>
              <input matInput formControlName="lastName" required>
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline">
            <mat-label>{{ 'auth.password' | translate }}</mat-label>
            <input matInput type="password" formControlName="password" required minlength="6">
          </mat-form-field>

          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || submitting()">
            @if (submitting()) { {{ 'auth.creatingAccount' | translate }} } @else { {{ 'auth.createAccount' | translate }} }
          </button>
        </form>

        <p class="alt">{{ 'auth.alreadyHaveAccount' | translate }} <a routerLink="/login">{{ 'nav.signIn' | translate }}</a></p>
      </div>
    </div>
  `,
  styles: [`
    .auth-shell { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: var(--color-bg); padding: 24px; }
    .card {
      background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg);
      padding: 40px; width: 420px; box-shadow: var(--shadow-md);
    }
    .brand-mark {
      display: inline-block; width: 28px; height: 28px; border-radius: 8px; margin-bottom: 16px;
      background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
    }
    h1 { font-family: var(--font-display); font-size: 22px; margin: 0 0 8px; }
    p { color: var(--color-ink-muted); font-size: 14px; margin: 0 0 20px; }
    form { display: flex; flex-direction: column; }
    mat-form-field { width: 100%; }
    .row { display: flex; gap: 12px; }
    .row mat-form-field { flex: 1; }
    button { margin-top: 8px; }
    .alt { margin-top: 20px; margin-bottom: 0; text-align: center; }
    .alt a { color: var(--color-primary); font-weight: 600; text-decoration: none; }
  `],
})

export class RegisterComponent {

  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  readonly submitting = signal(false);

  readonly form = this.fb.nonNullable.group({
    username: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  submit(): void {
    if (this.form.invalid) {
      return;
    }

    this.submitting.set(true);

    this.userService.register(this.form.getRawValue()).subscribe({
      next: () => {
        this.submitting.set(false);

        this.snackBar.open(
          'Account created. Check your email to verify it, then sign in.',
          'Dismiss',
          { duration: 6000 }
        );

        this.router.navigateByUrl('/login');
      },
      error: () => {
        this.submitting.set(false);
      },
    });
  }
}