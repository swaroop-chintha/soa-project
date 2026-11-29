#!/usr/bin/env bash
PORT=8090
echo "================================================================================"
echo " Aegis AI Orchestrator Status Check"
echo "================================================================================"

PID=$(lsof -ti :$PORT 2>/dev/null || true)
if [ -n "$PID" ]; then
  HEALTH=$(curl -s http://localhost:$PORT/health 2>/dev/null || true)
  if echo "$HEALTH" | grep -q '"status":"UP"'; then
    echo "Port:      $PORT (LISTENING)"
    echo "Process:   PID $PID"
    echo "Health:    UP & OPERATIONAL"
    echo "URL:       http://localhost:$PORT"
    echo "Details:   $HEALTH"
    exit 0
  else
    echo "Port:      $PORT (LISTENING)"
    echo "Process:   PID $PID"
    echo "Health:    UNHEALTHY / STARTING"
    exit 1
  fi
else
  echo "Status:   NOT RUNNING (Port $PORT is inactive)"
  exit 1
fi
