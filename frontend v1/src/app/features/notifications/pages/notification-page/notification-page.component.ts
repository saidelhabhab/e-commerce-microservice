import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NotificationStore } from '../../store/notification.store';
import { NOTIFICATION_FILTERS, NotificationFilter } from '../../models/notification-ui.model';
import { NotificationCardComponent } from '../../components/notification-card/notification-card.component';

@Component({
  selector: 'app-notification-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NotificationCardComponent],
  template: `
    <div class="mx-auto max-w-3xl px-4 py-8">
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink">Notifications</h1>
          <p class="mt-0.5 text-sm text-ink-muted">
            @if (store.unreadCount() > 0) {
              {{ store.unreadCount() }} unread
            } @else {
              You're all caught up
            }
          </p>
        </div>
        <div class="flex gap-2">
          @if (store.unreadCount() > 0) {
            <button
              type="button"
              (click)="store.markAll()"
              class="rounded-full border border-border px-3.5 py-1.5 text-sm font-medium text-ink hover:border-primary hover:text-primary"
            >
              Mark all as read
            </button>
          }
          @if (store.notifications().length > 0) {
            <button
              type="button"
              (click)="confirmDeleteAll()"
              class="rounded-full border border-border px-3.5 py-1.5 text-sm font-medium text-danger hover:border-danger hover:bg-danger-tint"
            >
              Delete all
            </button>
          }
        </div>
      </div>

      <!-- Search -->
      <div class="mb-4 flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-2 focus-within:border-primary">
        <svg viewBox="0 0 20 20" class="h-4 w-4 shrink-0 fill-none stroke-ink-faint stroke-2"><circle cx="9" cy="9" r="6"/><path d="M18 18l-4.3-4.3"/></svg>
        <input
          type="text"
          [(ngModel)]="searchTerm"
          (ngModelChange)="onSearchChange($event)"
          placeholder="Search notifications"
          class="w-full bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
        />
      </div>

      <!-- Filter chips -->
      <div class="mb-6 flex flex-wrap gap-2">
        @for (f of filters; track f.value) {
          <button
            type="button"
            (click)="store.setFilter(f.value)"
            class="rounded-full px-3.5 py-1.5 text-sm font-medium transition"
            [class.bg-primary]="store.selectedFilter() === f.value"
            [class.text-white]="store.selectedFilter() === f.value"
            [class.bg-bg]="store.selectedFilter() !== f.value"
            [class.text-ink-muted]="store.selectedFilter() !== f.value"
          >
            {{ f.label }}
          </button>
        }
      </div>

      <!-- Error -->
      @if (store.error()) {
        <div class="mb-4 rounded-lg border border-danger bg-danger-tint px-4 py-3 text-sm text-danger">
          {{ store.error() }}
        </div>
      }

      <!-- Loading skeleton (first load only) -->
      @if (store.loading() && store.notifications().length === 0) {
        <div class="flex flex-col gap-3">
          @for (i of skeletonRows; track i) {
            <div class="flex animate-pulse gap-3 rounded-xl border border-border bg-surface p-4">
              <div class="h-10 w-10 shrink-0 rounded-full bg-bg"></div>
              <div class="flex-1 space-y-2 py-1">
                <div class="h-3 w-1/3 rounded bg-bg"></div>
                <div class="h-3 w-2/3 rounded bg-bg"></div>
              </div>
            </div>
          }
        </div>
      }

      <!-- Empty state -->
      @if (!store.loading() && store.notifications().length === 0 && !store.error()) {
        <div class="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <svg viewBox="0 0 24 24" class="h-12 w-12 fill-none stroke-ink-faint stroke-[1.5]">
            <path d="M6 10a6 6 0 1112 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10z" />
            <path d="M10 19a2 2 0 004 0" />
          </svg>
          <h3 class="font-display text-base font-semibold text-ink">Nothing here yet</h3>
          <p class="max-w-xs text-sm text-ink-muted">
            @if (store.selectedFilter() !== 'ALL') {
              No notifications match this filter.
            } @else {
              We'll let you know when something happens with your orders.
            }
          </p>
          <a routerLink="/products" class="mt-1 rounded-full bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
            Browse products
          </a>
        </div>
      }

      <!-- List -->
      @if (store.notifications().length > 0) {
        <div class="flex flex-col gap-3">
          @for (n of store.notifications(); track n.id) {
            <app-notification-card
              [notification]="n"
              (markAsRead)="store.markAsRead($event)"
              (delete)="store.delete($event)"
            ></app-notification-card>
          }
        </div>

        @if (store.hasMore()) {
          <div class="mt-6 flex justify-center">
            <button
              type="button"
              (click)="store.loadMore()"
              [disabled]="store.loading()"
              class="rounded-full border border-border px-5 py-2 text-sm font-medium text-ink hover:border-primary hover:text-primary disabled:opacity-50"
            >
              {{ store.loading() ? 'Loading…' : 'Load more' }}
            </button>
          </div>
        }
      }
    </div>
  `,
})
export class NotificationPageComponent implements OnInit {
  readonly filters = NOTIFICATION_FILTERS;
  readonly skeletonRows = [1, 2, 3, 4, 5];
  searchTerm = '';
  private searchDebounce?: ReturnType<typeof setTimeout>;

  constructor(public store: NotificationStore) {}

  ngOnInit(): void {
    this.store.load();
  }

  onSearchChange(value: string): void {
    clearTimeout(this.searchDebounce);
    this.searchDebounce = setTimeout(() => this.store.setSearchTerm(value), 300);
  }

  confirmDeleteAll(): void {
    if (confirm('Delete all notifications? This can\'t be undone.')) {
      this.store.deleteAll();
    }
  }
}
