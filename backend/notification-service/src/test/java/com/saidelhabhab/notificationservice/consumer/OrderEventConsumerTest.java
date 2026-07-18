package com.saidelhabhab.notificationservice.consumer;

import com.saidelhabhab.commonevents.EventType;
import com.saidelhabhab.commonevents.NotificationEvent;
import com.saidelhabhab.notificationservice.service.EmailService;
import com.saidelhabhab.notificationservice.service.NotificationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class OrderEventConsumerTest {

    @Mock
    private NotificationService notificationService;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private OrderEventConsumer consumer;

    @Test
    void consume_whenEmailSendFails_stillRecordsNotificationExactlyOnceAndDoesNotRethrow() {
        // Regression test: EmailService used to rethrow on SMTP failure, which
        // propagated out of consume() and made Spring Kafka retry the entire
        // listener invocation — re-running notificationService.create() on
        // every retry and inserting duplicate rows for the same event.
        NotificationEvent event = NotificationEvent.builder()
                .eventType(EventType.ORDER_CREATED)
                .orderId(UUID.randomUUID())
                .customerId(UUID.randomUUID())
                .email("customer@example.com")
                .title("Order created")
                .message("Your order was created")
                .build();

        doThrow(new RuntimeException("SMTP auth failed")).when(emailService).sendEmail(event);

        assertThatCode(() -> consumer.consume(event)).doesNotThrowAnyException();

        verify(notificationService, times(1)).create(event);
    }
}
