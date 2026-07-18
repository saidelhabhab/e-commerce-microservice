package com.saidelhabhab.notificationservice.consumer;

import com.saidelhabhab.commonevents.NotificationEvent;
import com.saidelhabhab.notificationservice.service.EmailService;
import com.saidelhabhab.notificationservice.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderEventConsumer {

    private final NotificationService notificationService;
    private final EmailService emailService;

    @KafkaListener(
            topics = "notification-events",
            groupId = "notification-group"
    )
    public void consume(NotificationEvent event) {

        // Record the notification first — this must succeed exactly once.
        notificationService.create(event);

        // Email delivery is best-effort. If it fails (bad SMTP creds, provider
        // outage, etc.) we log it and move on — we do NOT want Spring Kafka's
        // error handler to retry this whole listener, which would re-run
        // notificationService.create() above and insert duplicate rows for
        // every retry attempt.
        try {
            emailService.sendEmail(event);
        } catch (Exception e) {
            log.warn("Failed to send notification email for order {} ({}): {}",
                    event.getOrderId(), event.getEventType(), e.getMessage());
        }

        log.info("Notification processed: {}", event.getEventType());
    }
}
