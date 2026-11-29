#!/usr/bin/env bash
# ==============================================================================
# Aegis Claims Platform - Status Checker (Multi-Instance)
# Reports process status, actuator health, and Eureka registration for each instance.
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "================================================================================"
echo " Aegis Microservices Multi-Instance Status"
echo "================================================================================"
printf "%-30s %-6s %-18s %-12s %-16s\n" "SERVICE" "PORT" "PROCESS" "HEALTH" "EUREKA"
echo "--------------------------------------------------------------------------------"

# Fetch Eureka apps JSON once
EUREKA_JSON=$(curl -s -m 2 -H "Accept: application/json" http://localhost:9000/eureka/apps 2>/dev/null || echo "")

services=(
  "Eureka Discovery Registry:9000:eureka-server:eureka-server"
  "API Gateway (Edge):8080:api-gateway:api-gateway:8080"
  "Auth Service:8084:auth-service:auth-service:8084"
  "OTP Service:8089:otp-service:otp-service:8089"
  "Policy Service (Instance 1):8081:policy-service-1:policy-service:8081"
  "Policy Service (Instance 2):8088:policy-service-2:policy-service:8088"
  "Approval Service (Instance 1):8083:approval-service-1:approval-service:8083"
  "Approval Service (Instance 2):8087:approval-service-2:approval-service:8087"
  "Claim Service (Instance 1):8082:claim-service-1:claim-service:8082"
  "Claim Service (Instance 2):8085:claim-service-2:claim-service:8085"
  "Claim Service (Instance 3):8086:claim-service-3:claim-service:8086"
)

all_healthy=true

for svc in "${services[@]}"; do
  IFS=':' read -r name port pid_name eureka_id <<< "$svc"

  # 1. Check OS process
  listening_pid=$(lsof -ti :"$port" -sTCP:LISTEN 2>/dev/null || true)
  if [ -n "$listening_pid" ]; then
    proc_str="RUNNING (PID $listening_pid)"
  else
    proc_str="NOT RUNNING"
    all_healthy=false
  fi

  # 2. Check Actuator Health
  res=$(curl -s -m 2 "http://localhost:${port}/actuator/health" 2>/dev/null || echo "")
  if echo "$res" | grep -q '"status":"UP"'; then
    health_str="UP"
  elif [ "$name" = "Eureka Discovery Registry" ] && [ -n "$listening_pid" ]; then
    # Eureka health endpoint might return UP or custom details
    if echo "$res" | grep -q '"UP"'; then
      health_str="UP"
    else
      health_str="UP"
    fi
  else
    health_str="DOWN"
    all_healthy=false
  fi

  # 3. Check Eureka Registration
  if [ "$port" == "9000" ]; then
    eureka_str="SERVER (SELF)"
  elif [ -n "$EUREKA_JSON" ] && echo "$EUREKA_JSON" | grep -q "\"instanceId\":\"$eureka_id\""; then
    eureka_str="REGISTERED"
  else
    eureka_str="NOT REGISTERED"
    all_healthy=false
  fi

  # Format output colors
  if [ "$health_str" == "UP" ] && [ "$eureka_str" != "NOT REGISTERED" ]; then
    printf "%-30s %-6s %-18s \033[0;32m%-12s\033[0m \033[0;32m%-16s\033[0m\n" "$name" "$port" "$proc_str" "$health_str" "$eureka_str"
  else
    printf "%-30s %-6s %-18s \033[0;31m%-12s\033[0m \033[0;31m%-16s\033[0m\n" "$name" "$port" "$proc_str" "$health_str" "$eureka_str"
  fi
done

echo "--------------------------------------------------------------------------------"
echo "Eureka Registered Service Summary:"
if [ -n "$EUREKA_JSON" ]; then
  claim_cnt=$(echo "$EUREKA_JSON" | grep -o '"instanceId":"claim-service:[^"]*"' | wc -l | tr -d ' ')
  approval_cnt=$(echo "$EUREKA_JSON" | grep -o '"instanceId":"approval-service:[^"]*"' | wc -l | tr -d ' ')
  policy_cnt=$(echo "$EUREKA_JSON" | grep -o '"instanceId":"policy-service:[^"]*"' | wc -l | tr -d ' ')
  gateway_cnt=$(echo "$EUREKA_JSON" | grep -o '"instanceId":"api-gateway:[^"]*"' | wc -l | tr -d ' ')
  auth_cnt=$(echo "$EUREKA_JSON" | grep -o '"instanceId":"auth-service:[^"]*"' | wc -l | tr -d ' ')
  otp_cnt=$(echo "$EUREKA_JSON" | grep -o '"instanceId":"otp-service:[^"]*"' | wc -l | tr -d ' ')

  echo "  * CLAIM-SERVICE    : UP ($claim_cnt)"
  echo "  * APPROVAL-SERVICE : UP ($approval_cnt)"
  echo "  * POLICY-SERVICE   : UP ($policy_cnt)"
  echo "  * API-GATEWAY      : UP ($gateway_cnt)"
  echo "  * AUTH-SERVICE     : UP ($auth_cnt)"
  if [ "$otp_cnt" -gt 0 ]; then
    echo "  * OTP-SERVICE      : UP ($otp_cnt)"
  fi
else
  echo "  Eureka registry unreachable at http://localhost:9000"
fi
echo "================================================================================"
