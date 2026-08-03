package com.saidelhabhab.notificationservice.exception;

import java.util.UUID;

/**
 * Thrown when a notification doesn't exist, OR exists but belongs to a
 * different customer. Deliberately the same message either way — telling a
 * caller "that notification belongs to someone else" would leak the
 * existence of another customer's data, so ownership checks fail closed
 * as a plain 404 instead of a 403.
 */
public class NotificationNotFoundException extends RuntimeException {

    public NotificationNotFoundException(UUID id) {
        super("Notification not found: " + id);
    }
}
