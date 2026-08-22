package com.saidelhabhab.notificationservice.service;

import com.saidelhabhab.commonevents.NotificationEvent;
import com.saidelhabhab.notificationservice.dto.NotificationDTO;
import com.saidelhabhab.notificationservice.dto.PageResponse;
import com.saidelhabhab.notificationservice.entity.Notification;
import com.saidelhabhab.notificationservice.exception.NotificationNotFoundException;
import com.saidelhabhab.notificationservice.mapper.NotificationMapper;
import com.saidelhabhab.notificationservice.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository repository;

    private final NotificationMapper mapper;

    public PageResponse<NotificationDTO> getMine(UUID customerId, Boolean read, int page, int size) {

        Pageable pageable = PageRequest.of(page, size);

        Page<Notification> result = (read == null)
                ? repository.findByCustomerIdOrderByCreatedAtDesc(customerId, pageable)
                : repository.findByCustomerIdAndReadFlagOrderByCreatedAtDesc(customerId, read, pageable);

        return PageResponse.of(result.map(mapper::toDto));
    }

    public long unreadCount(UUID customerId) {
        return repository.countByCustomerIdAndReadFlagFalse(customerId);
    }

    @Transactional
    public NotificationDTO markAsRead(UUID id, UUID customerId) {

        Notification notification = repository.findByIdAndCustomerId(id, customerId)
                .orElseThrow(() -> new NotificationNotFoundException(id));

        if (Boolean.FALSE.equals(notification.getReadFlag())) {
            notification.setReadFlag(true);
            repository.save(notification);
        }

        return mapper.toDto(notification);
    }

    /** @return how many rows were flipped from unread to read */
    @Transactional
    public int markAllAsRead(UUID customerId) {
        return repository.markAllAsReadForCustomer(customerId);
    }

    @Transactional
    public void delete(UUID id, UUID customerId) {

        if (!repository.existsByIdAndCustomerId(id, customerId)) {
            throw new NotificationNotFoundException(id);
        }

        repository.deleteById(id);
    }

    @Transactional
    public void deleteAllMine(UUID customerId) {
        repository.deleteByCustomerId(customerId);
    }

    public void create(NotificationEvent event) {

        Notification notification = Notification.builder()
                .eventType(event.getEventType().name())
                .customerId(event.getCustomerId())
                .title(event.getTitle())
                .email(event.getEmail())
                .message(event.getMessage())
                .readFlag(false)
                .createdAt(
                        event.getCreatedAt() != null
                                ? event.getCreatedAt()
                                : LocalDateTime.now()
                )
                .build();

        repository.save(notification);
    }

}
