# Signal Store — Angular 17 Frontend

A standalone-components Angular 17 frontend for the `ecommerce-microservices` Spring Boot backend, using Angular Material and Authorization Code + PKCE against Keycloak.

## 1. Prerequisites

- Node.js 18+ and npm
- The backend running locally (see the backend's own README) — Eureka, API Gateway, all 7 business services, Keycloak, Postgres, Kafka, Redis
- A Keycloak realm/client already configured (see below)

## 2. Install & run

```bash
npm install
ng serve
```

The app serves on **http://localhost:4200** and talks to the gateway at **http://localhost:8080/api** (see `src/environments/environment.ts` if you need to change either).

## 3. Keycloak client requirements

This app uses the Authorization Code flow with PKCE (no client secret in the browser). Your `ecommerce-client` in the `ecommerce-realm` realm needs:

| Setting | Value |
|---|---|
| Client type | Public |
| Standard flow (Authorization Code) | Enabled |
| PKCE Method | S256 |
| Direct access grants | Not required by this app |
| Valid redirect URIs | `http://localhost:4200/*` |
| Valid post logout redirect URIs | `http://localhost:4200/*` |
| Web origins | `http://localhost:4200` |

The app expects two roles to exist and be assignable: a realm role `USER` and a client role `client_user` on `ecommerce-client` (both already referenced by `user-service`'s registration flow).

### Setting up the ADMIN role (required for the admin dashboard)

Self-registration (`POST /api/public/auth/register`) only ever grants the `USER` realm role and `client_user` client role — on purpose, so nobody can sign themselves up as an admin. To get an admin account:

1. In the Keycloak admin console, go to **ecommerce-realm → Realm roles → Create role**, name it `ADMIN`.
2. Register a normal account through the app (or use an existing one), then in Keycloak go to **Users → (your user) → Role mapping → Assign role** and add `ADMIN`.
3. Log out and back in through the app. The JWT will now carry `ADMIN` in `realm_access.roles`, `roleGuard` will let the account into `/admin`, and the post-login redirect will send it straight to `/admin/dashboard` instead of the storefront.

Every backend service that has admin-only endpoints (`product-service` writes, `inventory-service`, `order-service`'s listing/status-change endpoints) checks for `ROLE_ADMIN` via a `KeycloakRoleConverter` mapping `realm_access.roles` → Spring authorities — so this one realm role change is enough to unlock both the frontend admin UI and the backend authorization for it.

## 4. Architecture notes

**`customerId` identity — now resolved server-side.** Earlier versions of this app used the Keycloak subject directly as `customerId`. That's been replaced: only `user-service` knows about Keycloak. Every other service (`cart-service`, `order-service`, `Wishlist-service`, `notification-service`) now has a `CurrentCustomerResolver` that takes the JWT off the incoming request, calls `user-service`'s internal endpoint (`GET /api/users/internal/resolve/{keycloakId}`) via Feign, and gets back the canonical `UserProfile.id` — which is what actually gets stored as `customerId` everywhere. The frontend no longer sends or needs to know a `customerId` at all; every cart/order/wishlist/notification call just hits a `/me`-style endpoint and the backend figures out who's asking from the bearer token. See each service's `security/CurrentCustomerResolver.java` and `client/UserServiceClient.java` on the backend if you want the details.

One consequence: a brand-new Keycloak user has no `UserProfile` row until `POST /api/users/init` runs (the `/callback` screen does this automatically after first login). If you call any cart/order/wishlist/notification endpoint before that, the resolver returns a friendly "finish setup" error instead of a stack trace.

**Every business service now requires a valid JWT.** `cart-service`, `order-service`, `Wishlist-service`, `notification-service`, and `inventory-service` all reject unauthenticated requests. `product-service` allows public `GET` (browsing the catalogue doesn't require login) but requires a JWT for create/update/delete. The frontend's `authInterceptor` already attaches the token to every call, so this should be transparent — but if you're testing with `curl`/Postman directly against a service, you'll need a bearer token now.

- **Checkout doesn't go through Kafka.** `cart-service`'s `/checkout` only flips the cart to `CHECKED_OUT` and publishes a `cart-checkout-events` Kafka message — nothing consumes that topic, so no order is ever created from it. The checkout page works around this by calling `POST /api/orders` directly with the cart's items, then best-effort calling cart checkout afterward to clear the cart.
- **No pagination/search/filtering on `GET /api/products`.** Fetched in full and filtered/sorted client-side. Fine for a local dev catalogue; revisit if it grows.
- **Carts expire after 30 minutes** (`cart-service`'s `expiresAt`).
- **Two backend error shapes.** `cart-service`/`order-service` return `{ success, message, error }`; `product-service`/`inventory-service`/`user-service` fall back to Spring Boot's default error body. `core/interceptors/error.interceptor.ts` normalizes both.

## 5. What's not wired up

- **Gateway itself still doesn't enforce JWTs** (`api-gateway`'s resource-server config is present in `application.yml` but there's no dependency/filter chain backing it). This is no longer the security hole it once was, though — every downstream service now validates the JWT independently, so an unauthenticated request gets rejected at the service regardless of what the gateway does. It's a defense-in-depth gap, not an open door.
- **`user-service`'s internal resolve endpoint** (`/api/users/internal/resolve/{keycloakId}`) is meant for service-to-service calls only, but the gateway's `/api/users/**` route doesn't exclude it, so it's technically reachable from the browser too. In a real deployment this should be network-restricted (e.g. only reachable inside the cluster). Fine for local dev.
- Payment is out of scope — placing an order just creates it as `CREATED`/reserves stock.
- The admin area is gated on the standard `USER` role (see `core/guards/role.guard.ts`) because the backend has no `ADMIN` role yet. Anyone with an account can currently reach `/admin`.
- Product variant management (creating/editing variants) isn't exposed in the admin product form — only flat product fields. The backend supports variants (`ProductVariantDTO[]`), so add that if you need it.
