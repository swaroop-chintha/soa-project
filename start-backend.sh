#!/usr/bin/env bash
# ==============================================================================
# Aegis Claims Platform - Multi-Instance Backend Services Launcher
# Starts Eureka Registry, Auth, Policy (2 instances), Approval (2 instances),
# Claim (3 instances), and API Gateway (1 instance).
# ==============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

mkdir -p logs

echo "=========================================================="
echo " Starting Aegis Microservices Stack (Multi-Instance Backend)"
echo "=========================================================="

# Load .env file into environment if present
if [ -f .env ]; then
  set -a
  source .env
  set +a
fi

JAVA_OPTS="-Deureka.instance.ip-address=127.0.0.1 -Deureka.instance.prefer-ip-address=true -Dspring.profiles.active=${SPRING_PROFILES_ACTIVE:-prod} -DDB_HOST=${DB_HOST:-localhost} -DDB_PORT=${DB_PORT:-5432} -DDATABASE_USERNAME=${DATABASE_USERNAME:-aegis_admin} -DDATABASE_PASSWORD=${DATABASE_PASSWORD:-aegis_secure_db_password}"

# Helper to check if a port is available without killing unrelated processes
check_port_available() {
  local port="$1"
  local svc_name="$2"
  local pid_file="$3"

  local listening_pid
  listening_pid=$(lsof -ti :"$port" -sTCP:LISTEN 2>/dev/null || true)
  if [ -n "$listening_pid" ]; then
    local cmd
    cmd=$(ps -p "$listening_pid" -o command= 2>/dev/null || true)
    if echo "$cmd" | grep -q "aegis\|target/.*\.jar\|spring"; then
      echo "  [ALREADY RUNNING] $svc_name is already running on port $port (PID $listening_pid)."
      echo "$listening_pid" > "$pid_file"
      return 1
    else
      echo "  [ERROR] Port $port is already in use by PID $listening_pid (unrelated process: $cmd)."
      echo "  Cannot start $svc_name. Unrelated processes will NOT be terminated."
      echo "  Please free port $port manually or choose another port."
      exit 1
    fi
  fi
  return 0
}

wait_for_health() {
  local port="$1"
  local name="$2"
  local max_attempts="${3:-35}"
  for ((i=1; i<=max_attempts; i++)); do
    if curl -s -m 2 "http://localhost:${port}/actuator/health" | grep -q '"UP"'; then
      echo "  [OK] $name is UP on Port $port!"
      return 0
    fi
    sleep 1
  done
  echo "  [WARN] Timed out waiting for $name on port $port (see logs in ./logs/)."
  return 1
}

# 1. Eureka Discovery Server (Port 9000)
if check_port_available 9000 "Eureka Server" "logs/eureka-server.pid"; then
  echo "[1/10] Starting Eureka Discovery Server (Port 9000)..."
  nohup java $JAVA_OPTS -Dserver.port=9000 -jar eureka-server/target/eureka-server-1.0.0-SNAPSHOT.jar > logs/eureka-server.log 2>&1 &
  echo $! > logs/eureka-server.pid
fi
wait_for_health 9000 "Eureka Server" 35

# 2. Auth Service (Port 8084)
if check_port_available 8084 "Auth Service" "logs/auth-service.pid"; then
  echo "[2/10] Starting Auth Service (Port 8084)..."
  nohup java $JAVA_OPTS -Dserver.port=8084 \
    -DGOOGLE_CLIENT_ID="${GOOGLE_CLIENT_ID}" \
    -DGOOGLE_CLIENT_SECRET="${GOOGLE_CLIENT_SECRET}" \
    -DGOOGLE_REDIRECT_URI="${GOOGLE_REDIRECT_URI:-http://localhost:3000/oauth2/callback}" \
    -jar auth-service/target/auth-service-1.0.0-SNAPSHOT.jar > logs/auth-service.log 2>&1 &
  echo $! > logs/auth-service.pid
fi

# 2b. OTP Service (Port 8089)
if check_port_available 8089 "OTP Service" "logs/otp-service.pid"; then
  echo "Starting OTP Service (Port 8089)..."
  nohup java $JAVA_OPTS -Dserver.port=8089 -jar otp-service/target/otp-service-1.0.0-SNAPSHOT.jar > logs/otp-service.log 2>&1 &
  echo $! > logs/otp-service.pid
fi

# 3. Policy Service - Instance 1 (Port 8081)
if check_port_available 8081 "Policy Service (Instance 1)" "logs/policy-service-1.pid"; then
  echo "[3/10] Starting Policy Service - Instance 1 (Port 8081)..."
  nohup java $JAVA_OPTS -Dserver.port=8081 -jar policy-service/target/policy-service-1.0.0-SNAPSHOT.jar > logs/policy-service-1.log 2>&1 &
  echo $! > logs/policy-service-1.pid
fi

# 4. Policy Service - Instance 2 (Port 8088)
if check_port_available 8088 "Policy Service (Instance 2)" "logs/policy-service-2.pid"; then
  echo "[4/10] Starting Policy Service - Instance 2 (Port 8088)..."
  nohup java $JAVA_OPTS -Dserver.port=8088 -jar policy-service/target/policy-service-1.0.0-SNAPSHOT.jar > logs/policy-service-2.log 2>&1 &
  echo $! > logs/policy-service-2.pid
fi

# 5. Approval Service - Instance 1 (Port 8083)
if check_port_available 8083 "Approval Service (Instance 1)" "logs/approval-service-1.pid"; then
  echo "[5/10] Starting Approval Service - Instance 1 (Port 8083)..."
  nohup java $JAVA_OPTS -Dserver.port=8083 -jar approval-service/target/approval-service-1.0.0-SNAPSHOT.jar > logs/approval-service-1.log 2>&1 &
  echo $! > logs/approval-service-1.pid
fi

# 6. Approval Service - Instance 2 (Port 8087)
if check_port_available 8087 "Approval Service (Instance 2)" "logs/approval-service-2.pid"; then
  echo "[6/10] Starting Approval Service - Instance 2 (Port 8087)..."
  nohup java $JAVA_OPTS -Dserver.port=8087 -jar approval-service/target/approval-service-1.0.0-SNAPSHOT.jar > logs/approval-service-2.log 2>&1 &
  echo $! > logs/approval-service-2.pid
fi

# 7. Claim Service - Instance 1 (Port 8082)
if check_port_available 8082 "Claim Service (Instance 1)" "logs/claim-service-1.pid"; then
  echo "[7/10] Starting Claim Service - Instance 1 (Port 8082)..."
  nohup java $JAVA_OPTS -Dserver.port=8082 -jar claim-service/target/claim-service-1.0.0-SNAPSHOT.jar > logs/claim-service-1.log 2>&1 &
  echo $! > logs/claim-service-1.pid
fi

# 8. Claim Service - Instance 2 (Port 8085)
if check_port_available 8085 "Claim Service (Instance 2)" "logs/claim-service-2.pid"; then
  echo "[8/10] Starting Claim Service - Instance 2 (Port 8085)..."
  nohup java $JAVA_OPTS -Dserver.port=8085 -jar claim-service/target/claim-service-1.0.0-SNAPSHOT.jar > logs/claim-service-2.log 2>&1 &
  echo $! > logs/claim-service-2.pid
fi

# 9. Claim Service - Instance 3 (Port 8086)
if check_port_available 8086 "Claim Service (Instance 3)" "logs/claim-service-3.pid"; then
  echo "[9/10] Starting Claim Service - Instance 3 (Port 8086)..."
  nohup java $JAVA_OPTS -Dserver.port=8086 -jar claim-service/target/claim-service-1.0.0-SNAPSHOT.jar > logs/claim-service-3.log 2>&1 &
  echo $! > logs/claim-service-3.pid
fi

# 10. API Gateway (Port 8080)
if check_port_available 8080 "API Gateway" "logs/api-gateway.pid"; then
  echo "[10/10] Starting API Gateway (Port 8080)..."
  nohup java $JAVA_OPTS -Dserver.port=8080 -jar api-gateway/target/api-gateway-1.0.0-SNAPSHOT.jar > logs/api-gateway.log 2>&1 &
  echo $! > logs/api-gateway.pid
fi

echo "Waiting for all microservice instances to become healthy and register with Eureka..."
sleep 6

echo ""
echo "=========================================================="
echo " Service Health Summary"
echo "=========================================================="
services=(
  "Eureka Registry:9000"
  "API Gateway (Edge):8080"
  "Auth Service:8084"
  "OTP Service:8089"
  "Policy Service (Instance 1):8081"
  "Policy Service (Instance 2):8088"
  "Approval Service (Instance 1):8083"
  "Approval Service (Instance 2):8087"
  "Claim Service (Instance 1):8082"
  "Claim Service (Instance 2):8085"
  "Claim Service (Instance 3):8086"
)

for svc in "${services[@]}"; do
  name="${svc%%:*}"
  port="${svc##*:}"
  status=$(curl -s -m 2 "http://localhost:${port}/actuator/health" 2>/dev/null || echo "FAILED")
  if echo "$status" | grep -q '"UP"'; then
    printf "  [OK]   %-32s (Port %4s) -> UP\n" "$name" "$port"
  else
    printf "  [WAIT] %-32s (Port %4s) -> Starting/Unreachable\n" "$name" "$port"
  fi
done

echo ""
echo "=========================================================="
echo " Eureka Registered Instances"
echo "=========================================================="
curl -s -H "Accept: application/json" http://localhost:9000/eureka/apps 2>/dev/null \
  | grep -o '"instanceId":"[^"]*"' | sed 's/"instanceId":/  - /g' || echo "  None yet"

echo "=========================================================="
echo " All instances launched! Logs available in ./logs/"
echo "=========================================================="
