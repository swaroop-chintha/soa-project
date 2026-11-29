#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/aegis-ai-orchestrator"

mkdir -p logs data

echo "=========================================================="
echo " Starting Aegis AI Orchestrator (Port 8090)"
echo "=========================================================="

# Check if port 8090 is in use
PID=$(lsof -ti :8090 -sTCP:LISTEN 2>/dev/null || true)
if [ -n "$PID" ]; then
  echo "  [ALREADY RUNNING] AI Orchestrator is running on port 8090 (PID $PID)."
  echo "$PID" > logs/ai-service.pid
  exit 0
fi

nohup python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8090 > logs/ai-service.log 2>&1 &
echo $! > logs/ai-service.pid

echo "Waiting for AI Orchestrator to become healthy..."
for i in {1..20}; do
  if curl -s http://localhost:8090/health | grep -q '"status":"UP"'; then
    echo "  [OK] Aegis AI Orchestrator is UP on port 8090!"
    exit 0
  fi
  sleep 1
done

echo "  [WARN] AI Orchestrator is taking longer than expected. Check logs/ai-service.log."
