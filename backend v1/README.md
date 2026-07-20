# 🛒 E-Commerce Microservices Platform

A modern **E-Commerce Backend Platform** built using **Spring Boot**, **Spring Cloud**, and **Microservices Architecture**.

The project demonstrates a scalable and production-oriented backend that includes authentication, product management, shopping cart, wishlist, order processing, inventory management, notifications, API Gateway, service discovery, and event-driven communication using Apache Kafka.

---

# 🚀 Architecture

The platform follows a **Microservices Architecture**, where each service has its own responsibility and database.

```
                        +----------------+
                        |   Angular UI   |
                        +--------+-------+
                                 |
                                 |
                         API Gateway (8080)
                                 |
        -----------------------------------------------------
        |        |         |         |        |             |
        |        |         |         |        |             |
 Product  Cart   Order   User   Wishlist  Inventory  Notification
 Service Service Service Service Service    Service      Service
        |
        |
     MySQL DB

                 Kafka
        -----------------------
        |                     |
 Inventory Events      Notification Events

                 Redis Cache

                 Eureka Server

                 Keycloak Authentication
```

---

# 📦 Microservices

| Service | Description | Port |
|----------|-------------|------|
| Discovery Server | Service Registry (Eureka) | 8761 |
| API Gateway | Entry point for all requests | 8080 |
| User Service | Authentication, user profile, Keycloak integration | 8087 |
| Product Service | Product & variants management | 8081 |
| Cart Service | Shopping cart management | 8085 |
| Wishlist Service | Wishlist management | 8086 |
| Order Service | Order processing | 8082 |
| Inventory Service | Stock reservation & inventory | 8083 |
| Notification Service | Email & notifications | 8084 |

---

# 🔐 Authentication

Authentication is implemented using **Keycloak**.

Features:

- User Registration
- User Login
- JWT Authentication
- Email Verification
- Role-Based Authorization
- User Profile Synchronization

Roles:

- USER
- ADMIN

---

# 🛍 Product Service

Features:

- Create Product
- Update Product
- Delete Product
- Product Categories
- Product Variants
- Product Images
- Product Search
- Product Filtering
- Pagination

---

# 🛒 Cart Service

Features:

- Create Active Cart
- Add Product
- Update Quantity
- Remove Item
- Checkout
- Cart Expiration
- Redis Cache

---

# ❤️ Wishlist Service

Features:

- Add Product
- Remove Product
- Get User Wishlist

---

# 📦 Order Service

Features:

- Create Order
- Order Status
- Payment Status
- Shipping Status
- Kafka Events

---

# 📦 Inventory Service

Features:

- Reserve Stock
- Release Stock
- Update Inventory
- Product Availability

---

# 🔔 Notification Service

Features:

- Email Notifications
- Database Notifications
- Kafka Consumer

---

# 📡 Event-Driven Communication

Apache Kafka is used for asynchronous communication between services.

Topics:

- order-events
- inventory-events
- notification-events
- cart-checkout-events

Example Flow:

1. Customer places an order.
2. Order Service publishes an event.
3. Inventory Service reserves stock.
4. Notification Service sends confirmation.
5. Order status is updated.

---

# 💾 Databases

Each microservice owns its own database.

- MySQL
- PostgreSQL (Keycloak)
- Redis (Cache)

---

# ⚡ Cache

Redis is used for:

- Shopping Cart Cache
- Fast Cart Retrieval
- Performance Optimization

---

# 🌐 Service Discovery

Netflix Eureka is used for:

- Service Registration
- Service Discovery
- Dynamic Communication

---

# 🚪 API Gateway

Spring Cloud Gateway provides:

- Request Routing
- JWT Authentication
- Load Balancing
- Centralized Entry Point

---

# 🐳 Docker Infrastructure

The project includes Docker support for:

- Kafka
- Zookeeper
- PostgreSQL
- Keycloak
- Redis
- Kafka UI

Start infrastructure:

```bash
docker compose up -d
```

---

# 🛠 Technology Stack

- Java 21
- Spring Boot 3
- Spring Cloud
- Spring Security
- Keycloak
- Spring Data JPA
- Hibernate
- MySQL
- PostgreSQL
- Redis
- Apache Kafka
- OpenFeign
- MapStruct
- Lombok
- Docker
- Docker Compose
- Maven

---

# 📂 Project Structure

```
ecommerce-microservices
│
├── discovery-server
├── api-gateway
├── user-service
├── product-service
├── cart-service
├── wishlist-service
├── order-service
├── inventory-service
├── notification-service
├── common-events
└── docker
```

---

# ▶️ Running the Project

## Clone

```bash
git clone https://github.com/saidelhabhab/ecommerce-microservices.git
```

## Start Infrastructure

```bash
docker compose up -d
```

## Start Eureka

```bash
cd discovery-server
mvn spring-boot:run
```

## Start API Gateway

```bash
cd api-gateway
mvn spring-boot:run
```

## Start Remaining Services

Run each microservice:

- user-service
- product-service
- cart-service
- wishlist-service
- order-service
- inventory-service
- notification-service

---

# 📌 Current Features

- ✅ JWT Authentication
- ✅ Keycloak Integration
- ✅ User Registration
- ✅ Email Verification
- ✅ Product Management
- ✅ Product Variants
- ✅ Shopping Cart
- ✅ Wishlist
- ✅ Order Processing
- ✅ Inventory Management
- ✅ Notifications
- ✅ Kafka Events
- ✅ Redis Cache
- ✅ Service Discovery
- ✅ API Gateway
- ✅ Docker Infrastructure

---

# 📖 License

This project is intended for learning purposes and demonstrates a modern Spring Boot Microservices architecture following production-oriented design principles.