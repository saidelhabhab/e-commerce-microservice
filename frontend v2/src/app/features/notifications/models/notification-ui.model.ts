import { NotificationEventType } from '../../../core/models/misc.model';

/** Filter chips shown on the /notifications page. */
export type NotificationFilter = 'ALL' | 'UNREAD' | 'READ' | 'ORDERS' | 'INVENTORY' | 'SYSTEM';

export const NOTIFICATION_FILTERS: { value: NotificationFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'UNREAD', label: 'Unread' },
  { value: 'READ', label: 'Read' },
  { value: 'ORDERS', label: 'Orders' },
  { value: 'INVENTORY', label: 'Inventory' },
  { value: 'SYSTEM', label: 'System' },
];

/** Which category a given backend eventType belongs to, for the filter chips above. */
export function categoryOf(eventType: NotificationEventType): 'ORDERS' | 'INVENTORY' | 'SYSTEM' {
  if (eventType?.startsWith('ORDER_')) return 'ORDERS';
  if (eventType?.startsWith('INVENTORY_')) return 'INVENTORY';
  return 'SYSTEM';
}
