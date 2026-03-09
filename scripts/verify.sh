#!/usr/bin/env bash
# Verify the e-commerce microservices stack is responding.
# Run from project root after: docker compose up -d

set -e
GATEWAY="${GATEWAY:-http://localhost:8080}"
MAX_ATTEMPTS=30
SLEEP=5

echo "Waiting for API Gateway at $GATEWAY (max ${MAX_ATTEMPTS}x ${SLEEP}s)..."
for i in $(seq 1 $MAX_ATTEMPTS); do
  if curl -sf "$GATEWAY/actuator/health" > /dev/null 2>&1; then
    echo "Gateway is up."
    break
  fi
  if [ "$i" -eq $MAX_ATTEMPTS ]; then
    echo "Gateway did not become ready in time."
    exit 1
  fi
  echo "  attempt $i/$MAX_ATTEMPTS..."
  sleep $SLEEP
done

echo ""
echo "1. Gateway health:"
curl -s "$GATEWAY/actuator/health" | head -c 200
echo -e "\n"

echo "2. Products (via gateway):"
curl -s "$GATEWAY/api/products" | head -c 400
echo -e "\n"

echo "3. Register (create user):"
REGISTER_RESP=$(curl -s -X POST "$GATEWAY/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email":"verify@example.com","password":"verify123","fullName":"Verify User"}')
echo "$REGISTER_RESP" | head -c 300
echo -e "\n"

echo "Done. If you see JSON above, the stack is working."
