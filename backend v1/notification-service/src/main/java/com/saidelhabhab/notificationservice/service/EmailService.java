package com.saidelhabhab.notificationservice.service;

import com.saidelhabhab.commonevents.NotificationEvent;
import jakarta.annotation.PostConstruct;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender sender;

    public void sendEmail(NotificationEvent event) {

        try {

            MimeMessage message = sender.createMimeMessage();

            MimeMessageHelper helper =
                    new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(event.getEmail());

            helper.setSubject(event.getTitle());

            String html = """
                    <!DOCTYPE html>
                    <html>
                    <body style="font-family:Arial,sans-serif;background:#f4f4f4;padding:20px;">

                        <div style="
                            max-width:600px;
                            margin:auto;
                            background:white;
                            border-radius:10px;
                            overflow:hidden;
                            box-shadow:0 2px 10px rgba(0,0,0,.1);
                        ">

                            <div style="
                                background:#2563eb;
                                color:white;
                                padding:20px;
                                text-align:center;
                            ">
                                <h2>Order Notification</h2>
                            </div>

                            <div style="padding:30px">

                                <h3>%s</h3>

                                <p>%s</p>

                                <hr>

                                <p>
                                    <strong>Order ID:</strong>
                                    %s
                                </p>

                                <p>
                                    <strong>Event:</strong>
                                    %s
                                </p>

                            </div>

                            <div style="
                                background:#f8f8f8;
                                text-align:center;
                                padding:15px;
                                color:#666;
                            ">
                                © Ecommerce Platform
                            </div>

                        </div>

                    </body>
                    </html>
                    """
                    .formatted(
                            event.getTitle(),
                            event.getMessage(),
                            event.getOrderId(),
                            event.getEventType()
                    );

            helper.setText(html, true);

            sender.send(message);

        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    @PostConstruct
    public void test() {
        System.out.println("MAIL USER = " + System.getenv("MAIL_USERNAME"));
    }
}