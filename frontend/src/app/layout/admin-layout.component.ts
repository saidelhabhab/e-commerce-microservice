import { Component, OnDestroy, OnInit, effect } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { AdminThemeService } from '../core/services/admin-theme.service';
import { TranslatePipe } from '../shared/pipes/translate.pipe';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, MatTooltipModule, TranslatePipe],
  template: `
    <div class="shell admin-shell" [attr.data-theme]="adminTheme.mode()">
      <aside class="sidebar">
        <a routerLink="/products" class="brand">
          <span class="brand-mark"></span> SIGNAL<span class="thin">admin</span>
        </a>
        <nav>
          <a routerLink="/admin/dashboard" routerLinkActive="active"><mat-icon>space_dashboard</mat-icon> {{ 'admin.nav.overview' | translate }}</a>
          <a routerLink="/admin/products" routerLinkActive="active"><mat-icon>inventory_2</mat-icon> {{ 'admin.nav.products' | translate }}</a>
          <a routerLink="/admin/inventory" routerLinkActive="active"><mat-icon>warehouse</mat-icon> {{ 'admin.nav.inventory' | translate }}</a>
          <a routerLink="/admin/orders" routerLinkActive="active"><mat-icon>receipt_long</mat-icon> {{ 'admin.nav.orders' | translate }}</a>
        </nav>
        <div class="sidebar-footer">
          <button (click)="adminTheme.toggle()" [matTooltip]="adminTheme.mode() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'">
            <mat-icon>{{ adminTheme.mode() === 'dark' ? 'light_mode' : 'dark_mode' }}</mat-icon>
            {{ adminTheme.mode() === 'dark' ? ('admin.lightMode' | translate) : ('admin.darkMode' | translate) }}
          </button>
          <a routerLink="/products"><mat-icon>storefront</mat-icon> {{ 'admin.backToStore' | translate }}</a>
          <button (click)="auth.logout()"><mat-icon>logout</mat-icon> {{ 'admin.signOut' | translate }}</button>
        </div>
      </aside>
      <main class="content">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .shell { display: flex; min-height: 100vh; background: var(--color-admin-bg); }
    .sidebar {
      width: 232px; flex-shrink: 0; background: var(--color-admin-surface); color: var(--color-admin-ink);
      border-right: 1px solid var(--color-admin-border);
      display: flex; flex-direction: column; padding: 20px 14px; gap: 24px;
      position: sticky; top: 0; height: 100vh;
    }
    .brand {
      display: flex; align-items: center; gap: 8px; color: var(--color-admin-ink); text-decoration: none;
      font-family: var(--font-display); font-weight: 700; font-size: 16px; padding: 0 8px;
    }
    .thin { font-weight: 400; color: var(--color-admin-ink-faint); }
    .brand-mark {
      width: 10px; height: 10px; border-radius: 3px;
      background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
    }
    nav { display: flex; flex-direction: column; gap: 2px; flex: 1; }
    nav a {
      display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--radius-sm);
      color: var(--color-admin-ink-muted); text-decoration: none; font-size: 14px; font-weight: 500;
    }
    nav a:hover { background: var(--color-admin-bg); }
    nav a.active { background: var(--color-primary); color: #fff; }
    .sidebar-footer { display: flex; flex-direction: column; gap: 2px; border-top: 1px solid var(--color-admin-border); padding-top: 12px; }
    .sidebar-footer a, .sidebar-footer button {
      display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--radius-sm);
      color: var(--color-admin-ink-muted); text-decoration: none; font-size: 14px; background: none; border: none;
      cursor: pointer; text-align: left; font-family: var(--font-body); width: 100%;
    }
    .sidebar-footer a:hover, .sidebar-footer button:hover { background: var(--color-admin-bg); color: var(--color-admin-ink); }
    .content { flex: 1; padding: 32px; min-width: 0; color: var(--color-admin-ink); }
  `],
})
export class AdminLayoutComponent implements OnInit, OnDestroy {
  constructor(public auth: AuthService, public adminTheme: AdminThemeService) {
    // Keeps body[data-admin-theme] (see styles.scss — used so Material
    // dialogs/menus, which CDK portals onto <body>, still pick up the
    // admin theme) in sync whenever the toggle changes while this layout
    // is mounted. The effect itself is harmless to create at any time;
    // ngOnInit/ngOnDestroy below are what scope its *effect on the DOM*
    // to only while an admin page is actually open.
    effect(() => {
      if (this.mounted) {
        document.body.setAttribute('data-admin-theme', this.adminTheme.mode());
      }
    });
  }

  private mounted = false;

  ngOnInit(): void {
    this.mounted = true;
    document.body.setAttribute('data-admin-theme', this.adminTheme.mode());
  }

  ngOnDestroy(): void {
    this.mounted = false;
    document.body.removeAttribute('data-admin-theme');
  }
}
