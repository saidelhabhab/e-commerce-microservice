package com.saidelhabhab.orderservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public class DashboardSummaryDTO {

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class Summary {
        private long todayOrders;
        private BigDecimal todayRevenue;
        private long totalOrders;
        private BigDecimal totalRevenue;
        private List<DailyStat> dailySeries;
        private List<TopProduct> topProducts;
        private List<OrderResponseDTO> recentOrders;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class DailyStat {
        private LocalDate date;
        private long orders;
        private BigDecimal revenue;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class TopProduct {
        private UUID productId;
        private String productName;
        private long quantitySold;
        private BigDecimal revenue;
    }
}
