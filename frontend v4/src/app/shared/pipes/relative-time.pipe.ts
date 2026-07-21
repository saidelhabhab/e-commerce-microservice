import { Pipe, PipeTransform } from '@angular/core';

/**
 * "5 minutes ago" / "Yesterday" / "2 days ago" / falls back to a short date
 * once it's more than a week old. Pure pipe — recomputed on each change
 * detection pass the value it's bound to changes, which is fine here since
 * notification lists re-render on every store update anyway.
 */
@Pipe({ name: 'relativeTime', standalone: true })
export class RelativeTimePipe implements PipeTransform {
  transform(value: string | Date | null | undefined): string {
    if (!value) return '';

    const date = typeof value === 'string' ? new Date(value) : value;
    if (Number.isNaN(date.getTime())) return '';

    const diffMs = Date.now() - date.getTime();
    const diffSec = Math.round(diffMs / 1000);

    if (diffSec < 5) return 'Just now';
    if (diffSec < 60) return `${diffSec} seconds ago`;

    const diffMin = Math.round(diffSec / 60);
    if (diffMin < 60) return diffMin === 1 ? '1 minute ago' : `${diffMin} minutes ago`;

    const diffHour = Math.round(diffMin / 60);
    if (diffHour < 24) return diffHour === 1 ? '1 hour ago' : `${diffHour} hours ago`;

    const diffDay = Math.round(diffHour / 24);
    if (diffDay === 1) return 'Yesterday';
    if (diffDay < 7) return `${diffDay} days ago`;

    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
