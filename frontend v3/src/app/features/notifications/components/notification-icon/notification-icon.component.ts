import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { NotificationEventType } from '../../../../core/models/misc.model';
import { iconForEventType } from '../../services/notification-icon.util';

@Component({
  selector: 'app-notification-icon',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" [ngClass]="spec.bgClass">
      <svg viewBox="0 0 24 24" class="h-5 w-5 fill-none stroke-current stroke-2" [ngClass]="spec.colorClass">
        <path [attr.d]="spec.path" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </span>
  `,
})
export class NotificationIconComponent {
  @Input({ required: true }) eventType!: NotificationEventType;

  get spec() {
    return iconForEventType(this.eventType);
  }
}
