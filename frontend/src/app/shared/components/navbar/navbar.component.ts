import { CommonModule } from '@angular/common';
import { Component, HostListener, OnDestroy, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { ThemeService } from '../../../core/services/theme.service';
import { I18nService, LangCode } from '../../../core/services/i18n.service';
import { PRODUCT_CATEGORIES, ProductCategory } from '../../../core/models/product.model';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { RelativeTimePipe } from '../../pipes/relative-time.pipe';
import { NotificationStore } from '../../../features/notifications/store/notification.store';
import { NotificationIconComponent } from '../../../features/notifications/components/notification-icon/notification-icon.component';

const UNREAD_REFRESH_INTERVAL_MS = 30_000;

type OpenMenu = 'none' | 'user' | 'notifications' | 'lang' | 'categories' | 'mobile';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, FormsModule, TranslatePipe, RelativeTimePipe, NotificationIconComponent],
  template: `
    <header class="sticky top-0 z-50 border-b border-border bg-surface/85 backdrop-blur supports-[backdrop-filter]:bg-surface/70">
      <div class="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 lg:px-6">
        <!-- Logo -->
        <a routerLink="/" class="flex shrink-0 items-center gap-2" (click)="closeAll()">
          <span class="flex items-end gap-[2px]" aria-hidden="true">
            <span class="h-2 w-1 rounded-sm bg-primary"></span>
            <span class="h-3 w-1 rounded-sm bg-primary"></span>
            <span class="h-4 w-1 rounded-sm bg-accent"></span>
          </span>
          <span class="font-display text-lg font-bold tracking-tight text-ink">
            SIGNAL<span class="font-medium text-ink-muted">store</span>
          </span>
        </a>

        <!-- Desktop nav -->
        <nav class="ml-2 hidden items-center gap-1 lg:flex">
          <a routerLink="/products" routerLinkActive="text-primary border-primary" [routerLinkActiveOptions]="{exact: false}"
             class="rounded-sm border-b-2 border-transparent px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink">
            {{ 'nav.products' | translate }}
          </a>

          <div class="relative">
            <button type="button" (click)="toggle('categories')"
                    class="flex items-center gap-1 rounded-sm border-b-2 border-transparent px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink">
              {{ 'nav.categories' | translate }}
              <svg viewBox="0 0 20 20" class="h-3.5 w-3.5 fill-current"><path d="M5.25 7.5l4.75 5 4.75-5z"/></svg>
            </button>
            @if (open() === 'categories') {
              <div class="absolute left-0 top-full mt-2 w-48 overflow-hidden rounded-lg border border-border bg-surface shadow-lg animate-fade-up">
                @for (cat of categories; track cat) {
                  <a [routerLink]="['/products']" [queryParams]="{ category: cat }" (click)="closeAll()"
                     class="block px-4 py-2.5 text-sm text-ink hover:bg-primary-tint hover:text-primary-dark">
                    {{ cat }}
                  </a>
                }
              </div>
            }
          </div>

          @if (auth.isLoggedIn() && !auth.isAdmin()) {
            <a routerLink="/orders" routerLinkActive="text-primary border-primary"
               class="rounded-sm border-b-2 border-transparent px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink">
              {{ 'nav.orders' | translate }}
            </a>
          }
          @if (auth.isAdmin()) {
            <a routerLink="/admin/dashboard" routerLinkActive="text-primary border-primary"
               class="rounded-sm border-b-2 border-transparent px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink">
              {{ 'nav.admin' | translate }}
            </a>
          }
        </nav>

        <!-- Search -->
        <form class="mx-2 hidden flex-1 items-center md:flex" (ngSubmit)="submitSearch()">
          <div class="flex w-full max-w-md items-center gap-2 rounded-full border border-border bg-bg px-3.5 py-2 focus-within:border-primary">
            <svg viewBox="0 0 20 20" class="h-4 w-4 shrink-0 fill-none stroke-ink-faint stroke-2"><circle cx="9" cy="9" r="6"/><path d="M18 18l-4.3-4.3"/></svg>
            <input type="text" [(ngModel)]="searchTerm" name="search" [placeholder]="'nav.search' | translate"
                   class="w-full bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none" />
          </div>
        </form>

        <span class="flex-1 md:hidden"></span>

        <!-- Right icon cluster -->
        <div class="flex shrink-0 items-center gap-1">
          @if (auth.isLoggedIn() && !auth.isAdmin()) {
            <a routerLink="/wishlist" aria-label="Wishlist" (click)="closeAll()"
               class="relative rounded-full p-2 text-ink-muted hover:bg-bg hover:text-danger">
              <svg viewBox="0 0 24 24" class="h-5 w-5 fill-current"><path d="M12 21s-7.5-4.6-10-9.1C.4 8.7 2 5 5.6 5c2 0 3.4 1 4.4 2.4C11 6 12.4 5 14.4 5 18 5 19.6 8.7 22 11.9 19.5 16.4 12 21 12 21z"/></svg>
              @if (wishlistCount() > 0) {
                <span class="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{{ wishlistCount() }}</span>
              }
            </a>

            <a routerLink="/cart" aria-label="Cart" (click)="closeAll()"
               class="relative rounded-full p-2 text-ink-muted hover:bg-bg hover:text-primary">
              <svg viewBox="0 0 24 24" class="h-5 w-5 fill-none stroke-current stroke-2"><path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6L5 3H2"/><circle cx="9" cy="20" r="1.4" fill="currentColor" stroke="none"/><circle cx="18" cy="20" r="1.4" fill="currentColor" stroke="none"/></svg>
              @if (cartCount() > 0) {
                <span class="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">{{ cartCount() }}</span>
              }
            </a>
          }

          <!-- Notification bell: every logged-in account (customer or admin)
               only ever sees its own notifications, so this isn't gated on
               isAdmin() the way wishlist/cart above are. -->
          @if (auth.isLoggedIn()) {
            <div class="relative">
              <button type="button" (click)="toggle('notifications')" aria-label="Notifications"
                      class="relative rounded-full p-2 text-ink-muted hover:bg-bg hover:text-ink">
                <svg viewBox="0 0 24 24" class="h-5 w-5 fill-none stroke-current stroke-2"><path d="M6 10a6 6 0 1112 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10z"/><path d="M10 19a2 2 0 004 0"/></svg>
                @if (notificationStore.unreadCount() > 0) {
                  <span class="absolute right-0 top-0.5 h-2 w-2 rounded-full bg-danger"></span>
                }
              </button>
              @if (open() === 'notifications') {
                <div class="absolute right-0 top-full mt-2 w-80 overflow-hidden rounded-lg border border-border bg-surface shadow-lg animate-fade-up">
                  <div class="flex items-center justify-between border-b border-border px-4 py-3">
                    <span class="text-sm font-semibold text-ink">{{ 'nav.notifications' | translate }}</span>
                    @if (notificationStore.unreadCount() > 0) {
                      <button type="button" (click)="notificationStore.markAll()" class="text-xs font-medium text-primary hover:underline">
                        Mark all read
                      </button>
                    }
                  </div>
                  <div class="max-h-80 overflow-y-auto">
                    @for (n of notificationStore.latestNotifications(); track n.id) {
                      <div class="group flex items-start gap-2.5 border-b border-border px-4 py-3 last:border-0" [class.bg-primary-tint]="!n.readFlag">
                        <app-notification-icon [eventType]="n.eventType"></app-notification-icon>
                        <div class="min-w-0 flex-1 cursor-pointer" (click)="n.readFlag || notificationStore.markAsRead(n.id)">
                          <p class="truncate text-sm font-medium text-ink">{{ n.title }}</p>
                          <p class="mt-0.5 line-clamp-2 text-xs text-ink-muted">{{ n.message }}</p>
                          <p class="mt-0.5 text-[11px] text-ink-faint">{{ n.createdAt | relativeTime }}</p>
                        </div>
                        <button type="button" (click)="notificationStore.delete(n.id)" aria-label="Delete"
                                class="shrink-0 rounded p-1 text-ink-faint opacity-0 hover:text-danger group-hover:opacity-100">
                          <svg viewBox="0 0 24 24" class="h-3.5 w-3.5 fill-none stroke-current stroke-2"><path d="M6 6l12 12M18 6L6 18"/></svg>
                        </button>
                      </div>
                    } @empty {
                      <p class="px-4 py-6 text-center text-sm text-ink-faint">{{ 'nav.noNotifications' | translate }}</p>
                    }
                  </div>
                  <div class="flex items-center justify-between border-t border-border px-4 py-2.5">
                    <a [routerLink]="auth.isAdmin() ? '/admin/notifications' : '/notifications'" (click)="closeAll()" class="text-xs font-semibold text-primary hover:underline">
                      View all
                    </a>
                    @if (notificationStore.notifications().length > 0) {
                      <button type="button" (click)="notificationStore.deleteAll(); closeAll()" class="text-xs font-medium text-danger hover:underline">
                        Delete all
                      </button>
                    }
                  </div>
                </div>
              }
            </div>
          }

          <!-- Language selector -->
          <div class="relative hidden sm:block">
            <button type="button" (click)="toggle('lang')" aria-label="Language"
                    class="flex items-center gap-1 rounded-full p-2 text-ink-muted hover:bg-bg hover:text-ink">
              <svg viewBox="0 0 24 24" class="h-5 w-5 fill-none stroke-current stroke-2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>
              <span class="text-xs font-semibold uppercase">{{ i18n.lang() }}</span>
            </button>
            @if (open() === 'lang') {
              <div class="absolute right-0 top-full mt-2 w-32 overflow-hidden rounded-lg border border-border bg-surface shadow-lg animate-fade-up">
                @for (l of langs; track l) {
                  <button type="button" (click)="setLang(l)"
                          class="flex w-full items-center justify-between px-4 py-2 text-sm hover:bg-primary-tint"
                          [class.text-primary]="i18n.lang() === l" [class.font-semibold]="i18n.lang() === l">
                    {{ l === 'en' ? 'English' : l === 'fr' ? 'Français' : 'العربية' }}
                  </button>
                }
              </div>
            }
          </div>

          <!-- Dark mode -->
          <button type="button" (click)="theme.toggle()" aria-label="Toggle dark mode"
                  class="rounded-full p-2 text-ink-muted hover:bg-bg hover:text-ink">
            @if (theme.mode() === 'dark') {
              <svg viewBox="0 0 24 24" class="h-5 w-5 fill-none stroke-current stroke-2"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg>
            } @else {
              <svg viewBox="0 0 24 24" class="h-5 w-5 fill-current"><path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/></svg>
            }
          </button>

          <!-- Auth cluster -->
          @if (auth.isLoggedIn()) {
            <div class="relative ml-1">
              <button type="button" (click)="toggle('user')" aria-label="Account"
                      class="flex items-center justify-center rounded-full bg-primary-tint p-2 text-primary-dark hover:brightness-95">
                <svg viewBox="0 0 24 24" class="h-5 w-5 fill-current"><path d="M12 12a5 5 0 100-10 5 5 0 000 10zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z"/></svg>
              </button>
              @if (open() === 'user') {
                <div class="absolute right-0 top-full mt-2 w-48 overflow-hidden rounded-lg border border-border bg-surface py-1 shadow-lg animate-fade-up">
                  @if (!auth.isAdmin()) {
                    <a routerLink="/profile" (click)="closeAll()" class="block px-4 py-2.5 text-sm text-ink hover:bg-primary-tint hover:text-primary-dark">{{ 'nav.profile' | translate }}</a>
                    <a routerLink="/dashboard" (click)="closeAll()" class="block px-4 py-2.5 text-sm text-ink hover:bg-primary-tint hover:text-primary-dark">{{ 'nav.dashboard' | translate }}</a>
                  }
                  <button type="button" (click)="signOut()" class="block w-full px-4 py-2.5 text-left text-sm text-danger hover:bg-danger-tint">{{ 'nav.signOut' | translate }}</button>
                </div>
              }
            </div>
          } @else {
            <button type="button" (click)="auth.login()" class="ml-1 hidden rounded-full border border-border px-3.5 py-1.5 text-sm font-medium text-ink hover:border-primary hover:text-primary sm:inline-flex">
              {{ 'nav.signIn' | translate }}
            </button>
            <a routerLink="/register" class="hidden rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-white hover:bg-primary-dark sm:inline-flex">
              {{ 'nav.signUp' | translate }}
            </a>
            <button type="button" (click)="auth.login('google')" aria-label="Continue with Google"
                    class="ml-1 inline-flex items-center justify-center rounded-full border border-border p-1.5 hover:border-primary">
              <svg viewBox="0 0 24 24" class="h-4 w-4">
                <path fill="#4285F4" d="M23.5 12.27c0-.82-.07-1.42-.22-2.05H12v3.9h6.5c-.13 1.05-.85 2.63-2.45 3.7l-.02.15 3.56 2.76.25.02c2.27-2.1 3.66-5.19 3.66-8.48"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.78-2.93c-1.02.7-2.4 1.2-4.15 1.2-3.18 0-5.87-2.1-6.83-5H1.27v3.02C3.25 21.3 7.28 24 12 24"/>
                <path fill="#FBBC05" d="M5.17 14.37A7.4 7.4 0 014.75 12c0-.82.14-1.62.4-2.37V6.6H1.27A11.9 11.9 0 000 12c0 1.93.46 3.76 1.27 5.4z"/>
                <path fill="#EA4335" d="M12 4.75c2.28 0 3.82.98 4.7 1.8l3.44-3.36C17.94 1.2 15.24 0 12 0 7.28 0 3.25 2.7 1.27 6.6l3.88 3.03c.96-2.9 3.65-4.88 6.85-4.88"/>
              </svg>
            </button>
          }

          <!-- Mobile menu toggle -->
          <button type="button" (click)="toggle('mobile')" aria-label="Menu"
                  class="ml-1 rounded-full p-2 text-ink-muted hover:bg-bg lg:hidden">
            <svg viewBox="0 0 24 24" class="h-5 w-5 fill-none stroke-current stroke-2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
          </button>
        </div>
      </div>

      <!-- Mobile panel -->
      @if (open() === 'mobile') {
        <div class="border-t border-border bg-surface px-4 py-3 lg:hidden">
          <form class="mb-3 flex items-center gap-2 rounded-full border border-border bg-bg px-3.5 py-2" (ngSubmit)="submitSearch()">
            <svg viewBox="0 0 20 20" class="h-4 w-4 shrink-0 fill-none stroke-ink-faint stroke-2"><circle cx="9" cy="9" r="6"/><path d="M18 18l-4.3-4.3"/></svg>
            <input type="text" [(ngModel)]="searchTerm" name="mobileSearch" [placeholder]="'nav.search' | translate"
                   class="w-full bg-transparent text-sm focus:outline-none" />
          </form>
          <div class="flex flex-col gap-1">
            <a routerLink="/products" (click)="closeAll()" class="rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-bg">{{ 'nav.products' | translate }}</a>
            <a routerLink="/categories" (click)="closeAll()" class="rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-bg">{{ 'nav.categories' | translate }}</a>
            @if (auth.isLoggedIn() && !auth.isAdmin()) {
              <a routerLink="/wishlist" (click)="closeAll()" class="rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-bg">{{ 'nav.wishlist' | translate }}</a>
              <a routerLink="/orders" (click)="closeAll()" class="rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-bg">{{ 'nav.orders' | translate }}</a>
            }
            @if (auth.isAdmin()) {
              <a routerLink="/admin/dashboard" (click)="closeAll()" class="rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-bg">{{ 'nav.admin' | translate }}</a>
            }
            @if (!auth.isLoggedIn()) {
              <button type="button" (click)="auth.login()" class="mt-1 rounded-md bg-primary px-3 py-2 text-left text-sm font-medium text-white">{{ 'nav.signIn' | translate }}</button>
            }
          </div>
        </div>
      }
    </header>

    @if (open() !== 'none') {
      <div class="fixed inset-0 z-40" (click)="closeAll()"></div>
    }
  `,
})
export class NavbarComponent implements OnDestroy {
  readonly categories: ProductCategory[] = PRODUCT_CATEGORIES;
  readonly langs: LangCode[] = ['en', 'fr', 'ar'];

  readonly open = signal<OpenMenu>('none');
  readonly cartCount = computed(() => this.cartService.cart()?.items?.length ?? 0);
  readonly wishlistCount = computed(() => this.wishlistService.items().length);

  searchTerm = '';

  private refreshTimer?: ReturnType<typeof setInterval>;

  constructor(
    public auth: AuthService,
    public theme: ThemeService,
    public i18n: I18nService,
    public notificationStore: NotificationStore,
    private cartService: CartService,
    private wishlistService: WishlistService,
    private router: Router,
  ) {
    // Notifications: every logged-in account, admin included, has its own
    // inbox. Wishlist stays customer-only — admins don't shop.
    if (this.auth.isLoggedIn()) {
      this.notificationStore.load();
      this.notificationStore.refreshCount();
      this.refreshTimer = setInterval(() => this.notificationStore.refreshCount(), UNREAD_REFRESH_INTERVAL_MS);
    }
    if (this.auth.isLoggedIn() && !this.auth.isAdmin()) {
      this.wishlistService.ensureLoaded();
    }
  }

  ngOnDestroy(): void {
    clearInterval(this.refreshTimer);
  }

  toggle(menu: OpenMenu): void {
    this.open.set(this.open() === menu ? 'none' : menu);
    if (menu === 'notifications' && this.open() === 'notifications') {
      // Dropdown just opened — refresh so it doesn't show a stale page
      // if it's been sitting closed since the last 30s tick.
      this.notificationStore.load();
    }
  }

  closeAll(): void {
    this.open.set('none');
  }

  setLang(l: LangCode): void {
    this.i18n.setLang(l);
    this.closeAll();
  }

  submitSearch(): void {
    const term = this.searchTerm.trim();
    this.closeAll();
    this.router.navigate(['/products'], { queryParams: term ? { search: term } : {} });
  }

  signOut(): void {
    this.closeAll();
    this.auth.logout();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeAll();
  }
}
