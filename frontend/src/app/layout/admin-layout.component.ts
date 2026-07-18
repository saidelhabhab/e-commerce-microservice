import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <a routerLink="/products" class="brand">
          <span class="brand-mark"></span> SIGNAL<span class="thin">admin</span>
        </a>
        <nav>
          <a routerLink="/admin/dashboard" routerLinkActive="active"><mat-icon>space_dashboard</mat-icon> Overview</a>
          <a routerLink="/admin/products" routerLinkActive="active"><mat-icon>inventory_2</mat-icon> Products</a>
          <a routerLink="/admin/inventory" routerLinkActive="active"><mat-icon>warehouse</mat-icon> Inventory</a>
          <a routerLink="/admin/orders" routerLinkActive="active"><mat-icon>receipt_long</mat-icon> Orders</a>
        </nav>
        <div class="sidebar-footer">
          <a routerLink="/products"><mat-icon>storefront</mat-icon> Back to store</a>
          <button (click)="auth.logout()"><mat-icon>logout</mat-icon> Sign out</button>
        </div>
      </aside>
      <main class="content">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .shell { display: flex; min-height: 100vh; background: var(--color-bg); }
    .sidebar {
      width: 232px; flex-shrink: 0; background: var(--color-admin-bg); color: #fff;
      display: flex; flex-direction: column; padding: 20px 14px; gap: 24px;
      position: sticky; top: 0; height: 100vh;
    }
    .brand {
      display: flex; align-items: center; gap: 8px; color: #fff; text-decoration: none;
      font-family: var(--font-display); font-weight: 700; font-size: 16px; padding: 0 8px;
    }
    .thin { font-weight: 400; color: #8B8F9B; }
    .brand-mark {
      width: 10px; height: 10px; border-radius: 3px;
      background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
    }
    nav { display: flex; flex-direction: column; gap: 2px; flex: 1; }
    nav a {
      display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--radius-sm);
      color: #C4C7D0; text-decoration: none; font-size: 14px; font-weight: 500;
    }
    nav a:hover { background: var(--color-admin-surface); }
    nav a.active { background: var(--color-primary); color: #fff; }
    .sidebar-footer { display: flex; flex-direction: column; gap: 2px; border-top: 1px solid var(--color-admin-border); padding-top: 12px; }
    .sidebar-footer a, .sidebar-footer button {
      display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--radius-sm);
      color: #C4C7D0; text-decoration: none; font-size: 14px; background: none; border: none;
      cursor: pointer; text-align: left; font-family: var(--font-body);
    }
    .sidebar-footer a:hover, .sidebar-footer button:hover { background: var(--color-admin-surface); }
    .content { flex: 1; padding: 32px; min-width: 0; }
  `],
})
export class AdminLayoutComponent {
  constructor(public auth: AuthService) {}
}
