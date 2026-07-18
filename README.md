# 🛒 E-Commerce Microservices Platform

A production-oriented **Full Stack E-Commerce Platform** built with **Spring Boot 3**, **Spring Cloud**, **Angular 17**, and **Microservices Architecture**.

The project demonstrates how to build a scalable cloud-native e-commerce application using modern backend and frontend technologies. It includes authentication with **Keycloak**, product management with variants and image galleries, shopping cart, wishlist, inventory management, order processing, notifications, API Gateway, service discovery, Redis caching, and event-driven communication with Apache Kafka.

---

# ✨ Features

## Backend

* Microservices Architecture
* Spring Cloud Gateway
* Netflix Eureka Service Discovery
* Keycloak Authentication & Authorization
* JWT Security
* OpenFeign Communication
* Apache Kafka Event Bus
* Redis Cache
* Docker Infrastructure
* REST APIs
* Product Variant Management
* Product Image Gallery
* Inventory Reservation
* Order Processing
* Wishlist
* Shopping Cart
* Notification Service
* Email Verification
* Role-Based Authorization

## Frontend

Built using **Angular 17 Standalone Components** with Angular Material.

Features include:

* Modern responsive UI
* Product catalog
* Product search & filtering
* Product details
* Product gallery
* Shopping cart
* Wishlist
* Checkout
* Authentication
* User profile
* Admin dashboard
* Product management
* Inventory management
* Orders management
* JWT Authentication
* Authorization Code + PKCE
* Route Guards
* HTTP Interceptors
* Signal Store state management

---

# 🚀 Architecture

```
                           +-------------------------+
                           |    Angular 17 Frontend  |
                           +-----------+-------------+
                                       |
                                       |
                             API Gateway (8080)
                                       |
    ------------------------------------------------------------------------
    |          |           |           |           |             |          |
 Product     Order       Cart      Wishlist      User      Inventory   Notification
 Service     Service     Service     Service    Service      Service      Service
    |                                                               |
    |                                                               |
 MySQL DB                                                     Kafka Events
                                                                   |
                                                       -------------------------
                                                       |                       |
                                               Inventory Events      Notification Events

                             Redis Cache

                             Eureka Server

                         Keycloak Authentication
```

---

# 📦 Microservices

| Service              | Description                            | Port |
| -------------------- | -------------------------------------- | ---- |
| Discovery Server     | Eureka Service Registry                | 8761 |
| API Gateway          | Entry point for all APIs               | 8080 |
| User Service         | Authentication, users, profiles        | 8087 |
| Product Service      | Products, variants, categories, images | 8081 |
| Cart Service         | Shopping cart                          | 8085 |
| Wishlist Service     | Wishlist                               | 8086 |
| Order Service        | Orders                                 | 8082 |
| Inventory Service    | Stock Management                       | 8083 |
| Notification Service | Email & Notifications                  | 8084 |

---

# 🔐 Authentication

Authentication is handled by **Keycloak** using **Authorization Code Flow + PKCE**.

## Features

* User Registration
* Login
* JWT Authentication
* Email Verification
* User Profile Synchronization
* Role-Based Authorization
* OAuth2 Authorization Code Flow
* PKCE

## Roles

* USER
* ADMIN

---

# 👨‍💻 Admin Role

For security reasons, self-registration only assigns the **USER** role.

To create an administrator:

1. Login to Keycloak Admin Console.
2. Open:

```
ecommerce-realm
```

3. Create the role:

```
ADMIN
```

4. Assign it to the desired user.

After logging in again, the application automatically redirects administrators to:

```
/admin/dashboard
```

Admin endpoints are protected using Spring Security (`ROLE_ADMIN`).

---

# 🛍 Product Service

Supports complete product management.

## Features

* Create Product
* Update Product
* Delete Product
* Categories
* Brands
* Product Variants
* Product Images
* Multiple Image Gallery
* Primary Image
* Image Reordering
* Product Search
* Product Filtering
* Pagination
* Product Status
* Product Visibility
* SEO Metadata
* Barcode
* Slug Generation

## Product Variants

Each product can be created as either:

### Simple Product

```
Samsung Charger

Price
Quantity
```

or

### Variant Product

```
iPhone 16 Pro

Black / 256GB
Black / 512GB
White / 256GB
White / 512GB
```

Each variant has its own:

* SKU
* Price
* Quantity
* Color
* Storage
* RAM

Inventory is managed independently for every variant.

---

# 🖼 Product Images

The platform supports a complete image gallery.

Features:

* Multiple Images
* Primary Image
* Gallery Images
* Replace Image
* Delete Image
* Reorder Images
* Automatic Main Image
* Image Preview
* Upload during Product Creation
* Upload after Product Creation

---

# 🛒 Cart Service

Features:

* Active Cart
* Add Product
* Update Quantity
* Remove Item
* Checkout
* Cart Expiration
* Redis Cache

---

# ❤️ Wishlist Service

Features:

* Add Product
* Remove Product
* Wishlist
* Product Synchronization

---

# 📦 Order Service

Features

* Create Order
* Order Status
* Payment Status
* Shipping Status
* Stock Reservation
* Kafka Events

---

# 📦 Inventory Service

Features

* Product Inventory
* Variant Inventory
* Reserve Stock
* Release Stock
* Update Inventory
* Availability Check

---

# 🔔 Notification Service

Features

* Email Notifications
* Database Notifications
* Kafka Consumers
* Order Notifications

---

# 📡 Event-Driven Communication

Apache Kafka enables asynchronous communication.

Topics

* order-events
* inventory-events
* notification-events
* cart-checkout-events

Example Flow

```
Customer
      |
      |
Place Order
      |
      |
Order Service
      |
Publish Event
      |
Kafka
      |
----------------------------
|                          |
Inventory Service     Notification Service
|                          |
Reserve Stock        Send Email
|
Order Updated
```

---

# 🗄 Databases

Every microservice owns its own database.

* MySQL
* PostgreSQL (Keycloak)
* Redis

---

# ⚡ Redis Cache

Used for:

* Shopping Cart
* Performance Optimization
* Fast Retrieval

---

# 🌐 Service Discovery

Netflix Eureka provides:

* Service Registration
* Service Discovery
* Dynamic Routing

---

# 🚪 API Gateway

Spring Cloud Gateway provides:

* Routing
* JWT Validation
* Centralized Entry Point
* Load Balancing

---

# 💻 Angular Frontend

The frontend is built with:

* Angular 17
* Standalone Components
* Angular Material
* Signal Store
* RxJS
* OAuth2 OIDC
* PKCE Authentication

---

# 🔑 Frontend Authentication

The Angular application authenticates users using Keycloak.

Requirements:

| Setting         | Value                   |
| --------------- | ----------------------- |
| Client Type     | Public                  |
| Flow            | Authorization Code      |
| PKCE            | S256                    |
| Redirect URI    | http://localhost:4200/* |
| Logout Redirect | http://localhost:4200/* |
| Web Origins     | http://localhost:4200   |

---

# 🏗 Project Structure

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
├── docker
│
└── frontend
    ├── Angular 17
    ├── Admin Dashboard
    ├── Storefront
    ├── Authentication
    └── Shared Components
```

---

# 🐳 Docker Infrastructure

Includes:

* Kafka
* Zookeeper
* PostgreSQL
* Keycloak
* Redis
* Kafka UI

Start infrastructure:

```bash
docker compose up -d
```

---

# 🛠 Technology Stack

## Backend

* Java 21
* Spring Boot 3
* Spring Cloud
* Spring Security
* Spring Data JPA
* Hibernate
* OpenFeign
* MapStruct
* Lombok
* Maven

## Frontend

* Angular 17
* Angular Material
* Signal Store
* RxJS
* OAuth2 OIDC

## Infrastructure

* Docker
* Docker Compose
* Kafka
* Redis
* PostgreSQL
* MySQL
* Keycloak

---

# ▶ Running the Project

## Clone

```bash
git clone https://github.com/saidelhabhab/ecommerce-microservices.git
```

## Start Infrastructure

```bash
docker compose up -d
```

## Start Backend

```bash
cd discovery-server
mvn spring-boot:run

cd api-gateway
mvn spring-boot:run
```

Run the remaining services:

* user-service
* product-service
* cart-service
* wishlist-service
* order-service
* inventory-service
* notification-service

## Start Frontend

```bash
cd frontend

npm install

ng serve
```

Application URLs

```
Frontend:
http://localhost:4200

Gateway:
http://localhost:8080

Eureka:
http://localhost:8761

Keycloak:
http://localhost:8090
```

---

# ✅ Current Features

* JWT Authentication
* OAuth2 Authorization Code + PKCE
* Keycloak Integration
* User Registration
* Email Verification
* Role-Based Authorization
* Product Management
* Product Variants
* Product Gallery
* Multiple Images
* Shopping Cart
* Wishlist
* Order Processing
* Inventory Management
* Notifications
* Kafka Events
* Redis Cache
* Service Discovery
* API Gateway
* Docker Infrastructure
* Angular Admin Dashboard
* Angular Storefront
* Responsive UI

---

# 🚧 Future Improvements

* Payment Gateway (Stripe)
* Reviews & Ratings
* Coupons
* Flash Sales
* Recommendation Engine
* Product Analytics
* Elasticsearch Search
* Admin Reports
* AI Product Recommendations
* Kubernetes Deployment

---

# 📖 License

This project is intended for educational and portfolio purposes and demonstrates a production-oriented full-stack e-commerce platform built with Spring Boot Microservices and Angular.
