#!/bin/bash
set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$PROJECT_ROOT/frontend"
LOG_DIR="$FRONTEND_DIR/logs"
PID_FILE="$FRONTEND_DIR/.vite.pid"
PORT=3000

echo "================================================================================"
echo " Starting Aegis Claims System Frontend (Vite + React)"
echo "================================================================================"

# 1. Verify directory
if [ ! -d "$FRONTEND_DIR" ]; then
  echo "Error: Frontend directory not found at $FRONTEND_DIR"
  exit 1
fi

cd "$FRONTEND_DIR"
mkdir -p "$LOG_DIR"

# 2. Check Node.js and npm
if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js is not installed or not in PATH."
  exit 1
fi
if ! command -v npm >/dev/null 2>&1; then
  echo "Error: npm is not installed or not in PATH."
  exit 1
fi

echo "Node.js version: $(node -v)"
echo "npm version:     $(npm -v)"

# 3. Check dependencies
if [ ! -d "node_modules" ]; then
  echo "Installing frontend dependencies..."
  npm install
fi

# 4. Check if port 3000 is occupied (listen only)
OCCUPIED_PID=$(lsof -ti :$PORT -sTCP:LISTEN || true)
if [ -n "$OCCUPIED_PID" ]; then
  HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:$PORT" 2>/dev/null || echo "000")
  if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "304" ]; then
    echo "================================================================================"
    echo " Aegis Frontend is ALREADY RUNNING and healthy on http://localhost:$PORT"
    echo " PID: $OCCUPIED_PID"
    echo "================================================================================"
    exit 0
  fi
  echo "Warning: Port $PORT is already in use by PID $OCCUPIED_PID."
  echo "Checking if it is a previous Vite process..."
  CMD=$(ps -p "$OCCUPIED_PID" -o comm= 2>/dev/null || true)
  if [[ "$CMD" == *"node"* ]] || [[ "$CMD" == *"vite"* ]]; then
    echo "Stopping existing node/vite process on port $PORT (PID $OCCUPIED_PID)..."
    kill "$OCCUPIED_PID" 2>/dev/null || true
    sleep 1
  else
    echo "Error: Port $PORT is occupied by an external application ($CMD, PID $OCCUPIED_PID)."
    echo "Please free port $PORT before running the frontend."
    exit 1
  fi
fi

# 5. Start Vite server in background
LOG_FILE="$LOG_DIR/vite.log"
echo "Starting Vite dev server on http://localhost:$PORT..."
CI=true nohup ./node_modules/.bin/vite --host --port $PORT < /dev/null > "$LOG_FILE" 2>&1 &
VITE_PID=$!
disown $VITE_PID 2>/dev/null || true
echo "$VITE_PID" > "$PID_FILE"

# 6. Wait for Vite server to become ready
echo "Waiting for Vite dev server to respond on http://localhost:$PORT..."
READY=0
for i in {1..30}; do
  if curl -s -o /dev/null -w "%{http_code}" "http://localhost:$PORT" | grep -q "200\|304"; then
    READY=1
    break
  fi
  sleep 1
done

if [ $READY -eq 1 ]; then
  echo "================================================================================"
  echo " Aegis Frontend is RUNNING successfully!"
  echo " URL:  http://localhost:$PORT"
  echo " PID:  $VITE_PID (saved in $PID_FILE)"
  echo " Logs: $LOG_FILE"
  echo "================================================================================"
  exit 0
else
  echo "Error: Vite dev server did not start properly within 30 seconds."
  echo "Recent logs from $LOG_FILE:"
  tail -n 25 "$LOG_FILE"
  exit 1
fi
