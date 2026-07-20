import { Injectable, computed, signal } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';
import { NotificationDTO } from '../../../core/models/misc.model';
import { NotificationFilter, categoryOf } from '../models/notification-ui.model';

const PAGE_SIZE = 20;

/**
 * Plain injectable + Angular signals — this codebase doesn't pull in
 * @ngrx/signals, so "store" here follows the same shape as
 * WishlistService/CartService: signal() for state, computed() for
 * derived values, methods for actions.
 */
@Injectable({ providedIn: 'root' })
export class NotificationStore {
  readonly notifications = signal<NotificationDTO[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly unreadCount = signal(0);
  readonly selectedFilter = signal<NotificationFilter>('ALL');
  readonly currentPage = signal(0);
  readonly hasMore = signal(false);

  readonly unreadNotifications = computed(() => this.notifications().filter((n) => !n.readFlag));
  readonly latestNotifications = computed(() => this.notifications().slice(0, 5));

  private searchTerm = '';

  constructor(private notificationService: NotificationService) {}

  setFilter(filter: NotificationFilter): void {
    if (this.selectedFilter() === filter) return;
    this.selectedFilter.set(filter);
    this.load();
  }

  setSearchTerm(term: string): void {
    const next = term.trim().toLowerCase();
    if (next === this.searchTerm) return;
    this.searchTerm = next;
    this.load();
  }

  /** Loads page 0 fresh, replacing whatever's currently held. */
  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.currentPage.set(0);

    const read = this.readFilterParam();

    this.notificationService.getMine(0, PAGE_SIZE, read).subscribe({
      next: (res) => {
        const page = res.data;
        this.notifications.set(this.applyClientFilter(page.content));
        this.hasMore.set(page.hasMore);
        this.loading.set(false);
      },
      error: () => {
        this.error.set("Couldn't load your notifications. Please try again.");
        this.loading.set(false);
      },
    });
  }

  /** Appends the next page for infinite scroll. */
  loadMore(): void {
    if (this.loading() || !this.hasMore()) return;

    const nextPage = this.currentPage() + 1;
    this.loading.set(true);

    this.notificationService.getMine(nextPage, PAGE_SIZE, this.readFilterParam()).subscribe({
      next: (res) => {
        const page = res.data;
        this.notifications.update((list) => [...list, ...this.applyClientFilter(page.content)]);
        this.currentPage.set(nextPage);
        this.hasMore.set(page.hasMore);
        this.loading.set(false);
      },
      error: () => {
        this.error.set("Couldn't load more notifications.");
        this.loading.set(false);
      },
    });
  }

  refreshCount(): void {
    this.notificationService.getUnreadCount().subscribe({
      next: (res) => this.unreadCount.set(res.data.count),
      error: () => { /* header badge just stays stale — not worth surfacing an error for */ },
    });
  }

  markAsRead(id: string): void {
    // Optimistic: the button that triggered this disappears immediately.
    const before = this.notifications();
    this.notifications.update((list) => list.map((n) => (n.id === id ? { ...n, readFlag: true } : n)));
    this.unreadCount.update((c) => Math.max(0, c - 1));

    this.notificationService.markAsRead(id).subscribe({
      error: () => {
        this.notifications.set(before);
        this.refreshCount();
        this.error.set("Couldn't mark that notification as read.");
      },
    });
  }

  markAll(): void {
    const before = this.notifications();
    const beforeCount = this.unreadCount();
    this.notifications.update((list) => list.map((n) => ({ ...n, readFlag: true })));
    this.unreadCount.set(0);

    this.notificationService.markAllAsRead().subscribe({
      error: () => {
        this.notifications.set(before);
        this.unreadCount.set(beforeCount);
        this.error.set("Couldn't mark all notifications as read.");
      },
    });
  }

  delete(id: string): void {
    const before = this.notifications();
    const wasUnread = before.find((n) => n.id === id)?.readFlag === false;
    this.notifications.update((list) => list.filter((n) => n.id !== id));
    if (wasUnread) this.unreadCount.update((c) => Math.max(0, c - 1));

    this.notificationService.delete(id).subscribe({
      error: () => {
        this.notifications.set(before);
        this.refreshCount();
        this.error.set("Couldn't delete that notification.");
      },
    });
  }

  deleteAll(): void {
    const before = this.notifications();
    const beforeCount = this.unreadCount();
    this.notifications.set([]);
    this.unreadCount.set(0);

    this.notificationService.deleteAll().subscribe({
      error: () => {
        this.notifications.set(before);
        this.unreadCount.set(beforeCount);
        this.error.set("Couldn't delete your notifications.");
      },
    });
  }

  /** true/false/undefined depending on filter — undefined means "don't filter server-side". */
  private readFilterParam(): boolean | undefined {
    const filter = this.selectedFilter();
    if (filter === 'UNREAD') return false;
    if (filter === 'READ') return true;
    return undefined;
  }

  /** Category (Orders/Inventory/System) and free-text search both happen
   *  client-side against the already-fetched page, since the backend's
   *  customer-facing /me endpoint only supports a `read` filter (the
   *  admin endpoint supports eventType, but customers hitting their own
   *  inbox don't get that param). Known limitation: `hasMore` reflects
   *  the *unfiltered* server page, so with a category filter active,
   *  "Load more" can require several clicks before new matching items
   *  appear on screen. Acceptable at this data volume; if inboxes grow
   *  large, move category filtering server-side (extend /me to accept
   *  eventType like /admin already does) rather than patching this. */
  private applyClientFilter(list: NotificationDTO[]): NotificationDTO[] {
    const filter = this.selectedFilter();
    let result = list;

    if (filter === 'ORDERS' || filter === 'INVENTORY' || filter === 'SYSTEM') {
      result = result.filter((n) => categoryOf(n.eventType) === filter);
    }

    if (this.searchTerm) {
      result = result.filter(
        (n) =>
          n.title.toLowerCase().includes(this.searchTerm) ||
          n.message.toLowerCase().includes(this.searchTerm),
      );
    }

    return result;
  }
}
