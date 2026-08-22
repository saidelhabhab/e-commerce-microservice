import { NotificationEventType } from '../../../core/models/misc.model';

export interface NotificationIconSpec {
  /** Tailwind text-color utility for the icon glyph. */
  colorClass: string;
  /** Tailwind bg-color utility for the icon's circular backdrop. */
  bgClass: string;
  /** SVG path data, drawn in a 24x24 viewBox. */
  path: string;
}

const RECEIPT: NotificationIconSpec = {
  colorClass: 'text-primary',
  bgClass: 'bg-primary-tint',
  path: 'M6 2h12v20l-3-2-3 2-3-2-3 2V2z M8 7h8 M8 11h8 M8 15h5',
};
const TRUCK: NotificationIconSpec = {
  colorClass: 'text-accent',
  bgClass: 'bg-accent-tint',
  path: 'M3 7h11v9H3z M14 10h4l3 3v3h-7v-6z M6.5 19a1.7 1.7 0 100-3.4 1.7 1.7 0 000 3.4z M17.5 19a1.7 1.7 0 100-3.4 1.7 1.7 0 000 3.4z',
};
const CHECK: NotificationIconSpec = {
  colorClass: 'text-success',
  bgClass: 'bg-success-tint',
  path: 'M12 2a10 10 0 100 20 10 10 0 000-20z M8 12l3 3 5-6',
};
const WARN: NotificationIconSpec = {
  colorClass: 'text-danger',
  bgClass: 'bg-danger-tint',
  path: 'M12 3l10 18H2L12 3z M12 10v4 M12 17h.01',
};
const CART: NotificationIconSpec = {
  colorClass: 'text-primary',
  bgClass: 'bg-primary-tint',
  path: 'M6 6h15l-1.5 9h-12z M6 6L5 3H2 M9 20a1.4 1.4 0 100-2.8 1.4 1.4 0 000 2.8z M18 20a1.4 1.4 0 100-2.8 1.4 1.4 0 000 2.8z',
};
const BELL: NotificationIconSpec = {
  colorClass: 'text-ink-muted',
  bgClass: 'bg-bg',
  path: 'M6 10a6 6 0 1112 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10z M10 19a2 2 0 004 0',
};

/**
 * Maps a backend eventType to an icon. Covers the event types that
 * actually exist today (ORDER_*, INVENTORY_*) plus a few forward-looking
 * ones (PROMOTION, WISHLIST_*, PAYMENT_*) so the UI doesn't need a code
 * change the moment the backend adds them — anything unrecognized still
 * gets a sensible generic bell.
 */
export function iconForEventType(eventType: NotificationEventType): NotificationIconSpec {
  switch (eventType) {
    case 'ORDER_CREATED':
    case 'ORDER_RESERVED':
      return CART;
    case 'ORDER_SHIPPED':
      return TRUCK;
    case 'ORDER_DELIVERED':
    case 'ORDER_PAID':
      return CHECK;
    case 'ORDER_PAYMENT_FAILED':
    case 'ORDER_CANCELLED':
    case 'NOTIFICATION_FAILED':
      return WARN;
    case 'ORDER_RECEIPT':
      return RECEIPT;
    case 'INVENTORY_RESERVED':
    case 'INVENTORY_RELEASED':
    case 'LOW_STOCK':
      return WARN;
    case 'PROMOTION':
    case 'WELCOME':
      return CHECK;
    case 'WISHLIST_BACK_IN_STOCK':
      return CART;
    default:
      return BELL;
  }
}
