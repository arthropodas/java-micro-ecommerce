# E-Commerce Microservices - Learning Project

A sample online purchase system (Flipkart/Amazon-style) built with **microservices** using **Python**, **Spring Boot**, and **React**. Designed for learning and mastering microservices patterns, reliability, and distributed systems.

## Architecture Overview

```
                    ┌─────────────────────────────────────────┐
                    │           React Frontend (Port 5173)     │
                    └─────────────────────┬───────────────────┘
                                          │
                    ┌─────────────────────▼───────────────────┐
                    │         API Gateway (Spring Boot :8080)  │
                    │  Routing, Auth, Rate Limit, Aggregation  │
                    └─────────────────────┬───────────────────┘
                                          │
     ┌──────────┬──────────┬──────────────┼──────────────┬──────────┐
     │          │          │              │              │          │
     ▼          ▼          ▼              ▼              ▼          ▼
┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐
│  User   │ │ Product │ │  Cart   │ │  Order  │ │ Payment │ │  (MQ)   │
│ Service │ │ Service │ │ Service │ │ Service │ │ Service │ │RabbitMQ │
│(Spring) │ │(Python) │ │(Python) │ │(Spring) │ │(Spring) │ │  :5672   │
│  :8081  │ │  :8001  │ │  :8002  │ │  :8082  │ │  :8083  │ │         │
└────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └─────────┘
     │           │           │           │           │
     ▼           ▼           ▼           ▼           ▼
  user_db    product_db   cart_db    order_db   payment_db
  (MySQL)     (MySQL)     (MySQL)    (MySQL)    (MySQL)
```

## Services & Technology Choices

| Service       | Stack        | Port | Purpose                          | Why this stack?                    |
|---------------|-------------|------|----------------------------------|------------------------------------|
| API Gateway   | Spring Boot | 8080 | Routing, JWT validation, proxy   | Mature ecosystem, resilience       |
| User Service  | Spring Boot | 8081 | Auth, registration, profile      | Spring Security, transactions      |
| Product       | Python      | 8001 | Catalog, search, categories      | FastAPI, quick read-heavy APIs     |
| Cart          | Python      | 8002 | Cart CRUD, session cart          | FastAPI, simple state               |
| Order         | Spring Boot | 8082 | Orders, history, status          | Transactions, reliability          |
| Payment       | Spring Boot | 8083 | Payments (mock), idempotency     | Critical path, Spring reliability  |

## Concepts You'll Learn

- **Service decomposition** – Bounded contexts (user, product, order, cart, payment)
- **API Gateway** – Single entry point, routing, cross-cutting concerns
- **Database per service** – Each service owns its data
- **Inter-service communication** – REST (sync), RabbitMQ (async events)
- **Resilience** – Retries, circuit breaker (Gateway), timeouts
- **Security** – JWT, API Gateway validation
- **Containerization** – Docker, Docker Compose

## Prerequisites

- **Docker & Docker Compose** (recommended)
- Or locally: **Java 17**, **Python 3.11+**, **Node.js 18+**, **MySQL 8**, **RabbitMQ**

## How to Run & Verify

### Step 1: Start all services (Docker)

From the project root (`/home/asif/Documents/micro`), start **all** services (MySQL ×5, RabbitMQ, user-service, product-service, cart-service, order-service, payment-service, api-gateway):

```bash
docker compose up -d --build
```

Wait 1–2 minutes for MySQL healthchecks and all services to start. Check that all containers are running:

```bash
docker compose ps
```

All services should show `Up` or `running`.

### Step 2: Verify APIs via Gateway

The frontend talks to the API Gateway at `http://localhost:8080`. Quick checks:

```bash
# Gateway health
curl -s http://localhost:8080/actuator/health

# Products (no auth)
curl -s http://localhost:8080/api/products | head -c 500

# Register a user
curl -s -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123","fullName":"Test User"}'
```

You should get JSON back (e.g. `{"token":"...","email":"test@example.com","userId":1}`).

### Step 3: Run the frontend

In a **new terminal**:

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. You can:

1. **Register** – create an account  
2. **Products** – view list (from Product service)  
3. **Add to cart** – login, then add items (Cart service)  
4. **Cart** – see cart and go to checkout  
5. **Checkout** – place order (Order + Payment services)  
6. **Orders** – view order history  

### Optional: Run verification script

From project root:

```bash
chmod +x scripts/verify.sh
./scripts/verify.sh
```

This script waits for the gateway to be ready, then calls health and products endpoints.

---

**URLs**

| What | URL |
|------|-----|
| Frontend | http://localhost:5173 |
| API Gateway | http://localhost:8080 |
| Gateway health | http://localhost:8080/actuator/health |
| RabbitMQ management | http://localhost:15672 (guest/guest) |  

## Troubleshooting

### "Host '...' is not allowed to connect to this MySQL server"

This happens when a Spring service (e.g. user-service) in Docker connects to MySQL from another container; MySQL may have created the user for `localhost` only. The project now includes init scripts in `scripts/mysql-init/` that grant each DB user access from any host (`%`).

**If you see this error:** Init scripts run only when MySQL initializes an **empty** data directory. If you already have MySQL volumes from a previous run, recreate them so the scripts run, then start all services again:

```bash
docker compose down -v
docker compose up -d --build
```

`-v` removes the named volumes so MySQL will re-run the init scripts (including the remote-access grants) on next startup. After that, `docker compose up -d --build` will start all services correctly. **Warning:** `down -v` deletes existing DB data.

## Running Locally (without Docker)

1. Start MySQL instances and RabbitMQ (or use Docker only for infra):
   ```bash
   docker compose up -d mysql-user mysql-product mysql-cart mysql-order mysql-payment rabbitmq
   ```

2. **User Service:** `cd services/user-service && ./mvnw spring-boot:run`  
3. **Product Service:** `cd services/product-service && pip install -r requirements.txt && uvicorn main:app --reload --port 8001`  
4. **Cart Service:** `cd services/cart-service && pip install -r requirements.txt && uvicorn main:app --reload --port 8002`  
5. **Order Service:** `cd services/order-service && ./mvnw spring-boot:run`  
6. **Payment Service:** `cd services/payment-service && ./mvnw spring-boot:run`  
7. **API Gateway:** `cd services/api-gateway && ./mvnw spring-boot:run`  
8. **Frontend:** `cd frontend && npm install && npm run dev`  

## API Flow Examples

- **Login:** `POST /api/auth/login` → User Service → JWT returned  
- **Products:** `GET /api/products` → Product Service  
- **Add to cart:** `POST /api/cart/items` → Cart Service (with `Authorization: Bearer <JWT>`)  
- **Place order:** `POST /api/orders` (cart snapshot) → Order Service → (async) Payment Service  

## Project Structure

```
micro/
├── docker-compose.yml          # All services + DBs + RabbitMQ
├── README.md
├── FUTURE_IMPLEMENTATIONS.md    # Future features with small examples
├── scripts/
│   ├── mysql-init/             # MySQL init SQL (remote host access)
│   └── verify.sh
├── frontend/                   # React (Vite) SPA
├── services/
│   ├── api-gateway/            # Spring Boot
│   ├── user-service/           # Spring Boot
│   ├── product-service/       # Python FastAPI
│   ├── cart-service/          # Python FastAPI
│   ├── order-service/         # Spring Boot
│   └── payment-service/       # Spring Boot
```

## Next Steps for Mastery

See **[FUTURE_IMPLEMENTATIONS.md](FUTURE_IMPLEMENTATIONS.md)** for small, project-specific examples of:

1. **Service discovery** (Eureka) – Gateway uses `lb://user-service`; services register with Eureka.
2. **Distributed tracing** (Zipkin/Micrometer) – Trace requests across Gateway and Order Service.
3. **Saga pattern** – Order publishes `OrderCreatedEvent` to RabbitMQ; Payment Service consumes and processes; compensation on failure.
4. **Kubernetes** – Example Deployment + Service for user-service.
5. **Contract testing** (Pact) – Gateway (consumer) contract test for User Service `/auth/register` response.
