#!/bin/bash

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_FILE="$PROJECT_ROOT/frontend/.vite.pid"
PORT=3000

echo "Stopping Aegis Frontend..."
PIDS=$(lsof -ti :$PORT 2>/dev/null || true)

if [ -n "$PIDS" ]; then
  for p in $PIDS; do
    echo "Stopping process on port $PORT (PID $p)..."
    kill "$p" 2>/dev/null || true
  done
  sleep 1
fi

if [ -f "$PID_FILE" ]; then
  SAVED_PID=$(cat "$PID_FILE" 2>/dev/null || true)
  if [ -n "$SAVED_PID" ]; then
    kill "$SAVED_PID" 2>/dev/null || true
  fi
  rm -f "$PID_FILE"
fi

echo "Frontend stopped."
