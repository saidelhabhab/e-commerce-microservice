import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, RouterLink],
  template: `
    <div class="auth-shell">
      <div class="card">
        <span class="brand-mark"></span>
        <h1>Sign in to Signal Store</h1>
        <p>You'll be redirected to our secure identity provider to continue.</p>
        <button mat-flat-button color="primary" (click)="auth.login()">
          <mat-icon>login</mat-icon> Continue with Keycloak
        </button>
        <p class="alt">New here? <a routerLink="/register">Create an account</a></p>
      </div>
    </div>
  `,
  styles: [`
    .auth-shell { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: var(--color-bg); }
    .card {
      background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg);
      padding: 40px; width: 380px; text-align: center; box-shadow: var(--shadow-md);
    }
    .brand-mark {
      display: inline-block; width: 28px; height: 28px; border-radius: 8px; margin-bottom: 16px;
      background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
    }
    h1 { font-family: var(--font-display); font-size: 22px; margin: 0 0 8px; }
    p { color: var(--color-ink-muted); font-size: 14px; margin: 0 0 24px; }
    button { width: 100%; }
    .alt { margin-top: 20px; margin-bottom: 0; }
    .alt a { color: var(--color-primary); font-weight: 600; text-decoration: none; }
  `],
})
export class LoginComponent implements OnInit {
  constructor(public auth: AuthService, private router: Router) {}

  ngOnInit(): void {
    if (this.auth.isLoggedIn() && this.auth.hasValidToken()) {
      this.router.navigateByUrl('/products');
    }
  }
}
