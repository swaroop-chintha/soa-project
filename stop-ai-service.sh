#!/usr/bin/env bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_FILE="$SCRIPT_DIR/aegis-ai-orchestrator/logs/ai-service.pid"

echo "Stopping Aegis AI Orchestrator..."
if [ -f "$PID_FILE" ]; then
  PID=$(cat "$PID_FILE")
  kill "$PID" 2>/dev/null || true
  rm -f "$PID_FILE"
fi

# Fallback: kill by port 8090 (listening process only)
PID=$(lsof -ti :8090 -sTCP:LISTEN 2>/dev/null || true)
if [ -n "$PID" ]; then
  kill "$PID" 2>/dev/null || true
  sleep 1
  kill -9 "$PID" 2>/dev/null || true
fi

echo "Aegis AI Orchestrator stopped."
