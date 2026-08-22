import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NotificationDTO } from '../../../../core/models/misc.model';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import { NotificationIconComponent } from '../notification-icon/notification-icon.component';

@Component({
  selector: 'app-notification-card',
  standalone: true,
  imports: [CommonModule, RelativeTimePipe, NotificationIconComponent],
  template: `
    <div
      class="group relative flex gap-3 rounded-xl border border-border bg-surface/80 p-4 shadow-sm backdrop-blur transition hover:shadow-md"
      [class.border-primary]="!notification.readFlag"
    >
      @if (!notification.readFlag) {
        <span class="absolute right-3 top-3 h-2 w-2 rounded-full bg-primary" aria-hidden="true"></span>
      }

      <app-notification-icon [eventType]="notification.eventType"></app-notification-icon>

      <div class="min-w-0 flex-1">
        <p class="truncate pr-4 text-sm font-semibold text-ink">{{ notification.title }}</p>
        <p class="mt-0.5 line-clamp-2 text-sm text-ink-muted">{{ notification.message }}</p>
        <p class="mt-1.5 text-xs text-ink-faint">{{ notification.createdAt | relativeTime }}</p>
      </div>

      <div class="flex shrink-0 flex-col items-end gap-1.5 opacity-0 transition group-hover:opacity-100">
        @if (!notification.readFlag) {
          <button
            type="button"
            (click)="markAsRead.emit(notification.id)"
            class="rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary-tint"
          >
            Mark read
          </button>
        }
        <button
          type="button"
          (click)="delete.emit(notification.id)"
          class="rounded-md px-2 py-1 text-xs font-medium text-danger hover:bg-danger-tint"
        >
          Delete
        </button>
      </div>
    </div>
  `,
})
export class NotificationCardComponent {
  @Input({ required: true }) notification!: NotificationDTO;
  @Output() markAsRead = new EventEmitter<string>();
  @Output() delete = new EventEmitter<string>();
}
