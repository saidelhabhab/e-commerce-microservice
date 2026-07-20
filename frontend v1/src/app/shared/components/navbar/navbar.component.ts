import { CommonModule } from '@angular/common';
import { Component, computed } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    CommonModule, RouterLink, RouterLinkActive,
    MatToolbarModule, MatButtonModule, MatIconModule, MatMenuModule, MatBadgeModule,
  ],
  template: `
    <mat-toolbar class="nav">
      <a routerLink="/products" class="brand">
        <span class="brand-mark"></span>
        SIGNAL<span class="brand-thin">store</span>
      </a>

      <nav class="links">
        <a routerLink="/products" routerLinkActive="active">Products</a>
        <a routerLink="/categories" routerLinkActive="active">Categories</a>
        @if (auth.isLoggedIn() && !auth.isAdmin()) {
          <a routerLink="/orders" routerLinkActive="active">Orders</a>
          <a routerLink="/wishlist" routerLinkActive="active">Wishlist</a>
        }
        @if (auth.isAdmin()) {
          <a routerLink="/admin/dashboard" routerLinkActive="active">Admin Dashboard</a>
        }
      </nav>

      <span class="spacer"></span>

      @if (auth.isLoggedIn() && !auth.isAdmin()) {
        <a mat-icon-button routerLink="/cart" aria-label="Cart" [matBadge]="cartCount()" matBadgeSize="small"
           [matBadgeHidden]="cartCount() === 0" matBadgeColor="accent">
          <mat-icon>shopping_bag</mat-icon>
        </a>
      }

      @if (auth.isLoggedIn()) {
        <button mat-icon-button [matMenuTriggerFor]="userMenu" aria-label="Account">
          <mat-icon>account_circle</mat-icon>
        </button>
        <mat-menu #userMenu="matMenu">
          @if (!auth.isAdmin()) {
            <a mat-menu-item routerLink="/profile"><mat-icon>person</mat-icon> Profile</a>
            <a mat-menu-item routerLink="/dashboard"><mat-icon>dashboard</mat-icon> Dashboard</a>
          }
          <button mat-menu-item (click)="auth.logout()"><mat-icon>logout</mat-icon> Sign out</button>
        </mat-menu>
      } @else {
        <button mat-stroked-button color="primary" (click)="auth.login()">Sign in</button>
      }
    </mat-toolbar>
  `,
  styles: [`
    .nav {
      background: var(--color-surface);
      color: var(--color-ink);
      border-bottom: 1px solid var(--color-border);
      gap: 8px;
    }
    .brand {
      display: flex; align-items: center; gap: 8px;
      font-family: var(--font-display); font-weight: 700; font-size: 18px;
      color: var(--color-ink); text-decoration: none; letter-spacing: 0.02em;
    }
    .brand-thin { font-weight: 500; color: var(--color-ink-muted); }
    .brand-mark {
      width: 10px; height: 10px; border-radius: 3px;
      background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
    }
    .links { display: flex; gap: 4px; margin-left: 32px; }
    .links a {
      padding: 8px 12px; border-radius: var(--radius-sm);
      color: var(--color-ink-muted); text-decoration: none; font-weight: 500; font-size: 14px;
      border-bottom: 2px solid transparent;
    }
    .links a.active { color: var(--color-primary); border-bottom-color: var(--color-primary); }
    .spacer { flex: 1 1 auto; }
    @media (max-width: 768px) {
      .links { display: none; }
    }
  `],
})
export class NavbarComponent {
  readonly cartCount = computed(() => this.cartService.cart()?.items?.length ?? 0);

  constructor(public auth: AuthService, private cartService: CartService) {}
}
