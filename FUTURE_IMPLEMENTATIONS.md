# Future Implementations – Small Examples for This Project

This document describes **planned enhancements** with minimal, project-specific examples. Use these as a reference when implementing each feature.

---

## 1. Service Discovery (Eureka)

**Goal:** Gateway and clients discover service instances by name instead of hardcoded URLs.

### 1.1 Add Eureka Server (e.g. in `docker-compose`)

```yaml
# Add to docker-compose.yml
eureka-server:
  image: steeltoeoss/eureka-server:latest
  ports:
    - "8761:8761"
  environment:
    EUREKA_CLIENT_REGISTERWITHEUREKA: "false"
    EUREKA_CLIENT_FETCHREGISTRY: "false"
```

Or use Spring Cloud Netflix Eureka Server in a new module `services/eureka-server`.

### 1.2 User Service – register with Eureka

**`services/user-service/pom.xml`** – add:

```xml
<dependency>
    <groupId>org.springframework.cloud</groupId>
    <artifactId>spring-cloud-starter-netflix-eureka-client</artifactId>
</dependency>
```

**`services/user-service/src/main/resources/application.yml`** – add:

```yaml
eureka:
  client:
    service-url:
      defaultZone: ${EUREKA_SERVER_URL:http://localhost:8761/eureka/}
  instance:
    prefer-ip-address: true
```

### 1.3 API Gateway – discover by service name

**`services/api-gateway/pom.xml`** – add Eureka client.

**`services/api-gateway/src/main/resources/application.yml`** – route by service id:

```yaml
spring:
  cloud:
    gateway:
      routes:
        - id: user-service
          uri: lb://user-service   # lb = load balance via Eureka
          predicates:
            - Path=/api/auth/**,/api/users/**
          filters:
            - StripPrefix=1
```

**Effect:** Gateway uses `lb://user-service` instead of `http://user-service:8081`; new instances register and get traffic automatically.

---

## 2. Distributed Tracing (Zipkin / Micrometer)

**Goal:** Trace a request from Gateway → Order Service → Payment (or Cart) with one trace ID.

### 2.1 Add Zipkin and dependencies

**`docker-compose.yml`** – add:

```yaml
zipkin:
  image: openzipkin/zipkin:latest
  ports:
    - "9411:9411"
```

**`services/api-gateway/pom.xml`** – add:

```xml
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-tracing-bridge-brave</artifactId>
</dependency>
<dependency>
    <groupId>io.zipkin.reporter2</groupId>
    <artifactId>zipkin-reporter-brave</artifactId>
</dependency>
```

### 2.2 Gateway – send traces to Zipkin

**`services/api-gateway/src/main/resources/application.yml`** – add:

```yaml
management:
  tracing:
    sampling:
      probability: 1.0
  zipkin:
    tracing:
      endpoint: ${ZIPKIN_URL:http://localhost:9411/api/v2/spans}
```

**`services/order-service`** – same dependencies and config (with its own `application.yml`).

**Effect:** Call `POST /api/orders` then open `http://localhost:9411` and search by trace ID or service name to see Gateway → Order Service span tree.

---

## 3. Saga Pattern (Order → Payment via RabbitMQ)

**Goal:** Order created asynchronously triggers payment; on payment failure, order can be marked for cancellation (simple compensation).

### 3.1 Order Service – publish event

**`services/order-service/pom.xml`** – add:

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-amqp</artifactId>
</dependency>
```

**New class** `services/order-service/.../messaging/OrderEventPublisher.java`:

```java
package com.ecommerce.order.messaging;

import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class OrderEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    @Value("${order.exchange:order.events}")
    private String exchange;

    @Value("${order.routing-key.order-created:order.created}")
    private String routingKey;

    public OrderEventPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void publishOrderCreated(Long orderId, Long userId, Double totalAmount) {
        OrderCreatedEvent event = new OrderCreatedEvent(orderId, userId, totalAmount);
        rabbitTemplate.convertAndSend(exchange, routingKey, event);
    }
}
```

**Event DTO** (same module or shared lib):

```java
public record OrderCreatedEvent(Long orderId, Long userId, Double totalAmount) {}
```

**In `OrderService.createOrder()`** – after `orderRepository.save(order)`:

```java
orderEventPublisher.publishOrderCreated(order.getId(), userId, order.getTotalAmount());
```

**`application.yml`** – add:

```yaml
spring:
  rabbitmq:
    host: ${RABBITMQ_HOST:localhost}
    port: 5672
    username: guest
    password: guest
```

### 3.2 Payment Service – consume event and compensate

**`services/payment-service`** – add `spring-boot-starter-amqp` and a listener:

```java
package com.ecommerce.payment.messaging;

import com.ecommerce.payment.service.PaymentService;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class OrderCreatedListener {

    private final PaymentService paymentService;

    public OrderCreatedListener(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @RabbitListener(queues = "${payment.queue.order-created:payment.order.created}")
    public void handleOrderCreated(OrderCreatedEvent event) {
        try {
            paymentService.processPaymentForOrder(event.userId(), event.orderId(), event.totalAmount());
        } catch (Exception e) {
            // Publish OrderPaymentFailed for Order Service to compensate (e.g. set status CANCELLED)
        }
    }
}
```

**Compensation example:** Order Service listens to `order.payment.failed` and updates order status to `CANCELLED` or `PAYMENT_FAILED`.

**RabbitMQ setup:** Define exchange `order.events` and queue `payment.order.created` with binding (e.g. via `@Bean` `Queue`, `DirectExchange`, `Binding` in a config class, or RabbitMQ management UI).

**Effect:** Create order → event published → Payment Service processes in background; failure path can trigger compensation in Order Service.

---

## 4. Kubernetes Manifests (minimal example)

**Goal:** Run one service (e.g. user-service) on Kubernetes.

### 4.1 Deployment + Service for user-service

**`k8s/user-service-deployment.yaml`**:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: user-service
  labels:
    app: user-service
spec:
  replicas: 1
  selector:
    matchLabels:
      app: user-service
  template:
    metadata:
      labels:
        app: user-service
    spec:
      containers:
        - name: user-service
          image: user-service:1.0.0
          ports:
            - containerPort: 8081
          env:
            - name: SPRING_DATASOURCE_URL
              valueFrom:
                secretKeyRef:
                  name: user-db-secret
                  key: url
            - name: SPRING_DATASOURCE_USERNAME
              valueFrom:
                secretKeyRef:
                  name: user-db-secret
                  key: username
            - name: SPRING_DATASOURCE_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: user-db-secret
                  key: password
          readinessProbe:
            httpGet:
              path: /actuator/health
              port: 8081
            initialDelaySeconds: 30
            periodSeconds: 10
---
apiVersion: v1
kind: Service
metadata:
  name: user-service
spec:
  selector:
    app: user-service
  ports:
    - port: 80
      targetPort: 8081
```

**Usage:** Build image, create Secret `user-db-secret` with DB URL/username/password, then `kubectl apply -f k8s/user-service-deployment.yaml`. Repeat pattern for other services and add Ingress for the API Gateway.

---

## 5. Contract Testing (Pact) – Gateway vs User Service

**Goal:** Ensure the API Gateway’s expectation of the User Service (e.g. register response) matches what User Service actually provides.

### 5.1 Gateway as consumer – define contract

**`services/api-gateway/pom.xml`** – add (JUnit 5 + Pact):

```xml
<dependency>
    <groupId>au.com.dius.pact.consumer</groupId>
    <artifactId>junit5</artifactId>
    <version>1.6.11</version>
    <scope>test</scope>
</dependency>
```

**Test** `services/api-gateway/src/test/.../UserServiceContractTest.java`:

```java
import au.com.dius.pact.consumer.MockServer;
import au.com.dius.pact.consumer.dsl.PactDslWithProvider;
import au.com.dius.pact.consumer.dsl.PactDslJsonBody;
import au.com.dius.pact.consumer.junit5.PactConsumerTestExt;
import au.com.dius.pact.consumer.junit5.PactTestFor;
import au.com.dius.pact.core.model.V4Pact;
import au.com.dius.pact.core.model.annotations.Pact;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.web.client.RestTemplate;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(PactConsumerTestExt.class)
class UserServiceContractTest {

    @Pact(consumer = "api-gateway", provider = "user-service")
    V4Pact registerPact(PactDslWithProvider builder) {
        PactDslJsonBody body = new PactDslJsonBody()
            .stringType("token")
            .stringType("email", "test@example.com")
            .numberType("userId", 1L);
        return builder
            .uponReceiving("POST register returns auth response")
            .path("/auth/register")
            .method("POST")
            .body("{\"email\":\"test@example.com\",\"password\":\"pass\",\"fullName\":\"Test\"}")
            .willRespondWith()
            .status(200)
            .body(body)
            .toPact();
    }

    @Test
    @PactTestFor(providerName = "user-service", port = "8080")
    void whenGatewayProxiesRegister_expectAuthResponse(MockServer mockServer) {
        String url = mockServer.getUrl() + "/auth/register";
        var response = new RestTemplate().postForEntity(url, requestBody(), String.class);
        assertThat(response.getStatusCode().is2xxSuccessful()).isTrue();
        assertThat(response.getBody()).contains("token", "test@example.com");
    }

    private static String requestBody() {
        return "{\"email\":\"test@example.com\",\"password\":\"pass\",\"fullName\":\"Test\"}";
    }
}
```

### 5.2 User Service as provider – verify contract

Run Pact verification in user-service against the published contract (e.g. from Pact Broker or file). Provider test starts the app and replays the consumer’s requests; if User Service response shape changes, the test fails.

**Effect:** Contract is defined by the consumer (Gateway); User Service is verified against it so breaking changes are caught before integration.

---

## Summary

| Feature              | Where it applies              | Small example in this project                          |
|----------------------|-------------------------------|--------------------------------------------------------|
| Service discovery    | Gateway, all services         | Eureka client in user-service; Gateway `lb://user-service` |
| Distributed tracing  | Gateway, Order (and others)  | Zipkin + Micrometer in api-gateway & order-service    |
| Saga (async events)  | Order, Payment                | Order publishes `OrderCreatedEvent`; Payment consumes  |
| Kubernetes           | All services                  | One Deployment + Service for user-service              |
| Contract testing     | Gateway ↔ User Service        | Pact consumer test for `/auth/register`                |

Implement these incrementally: start with one service (e.g. Eureka + user-service), then add Gateway discovery, then tracing, then saga, then K8s and Pact.
