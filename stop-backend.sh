#!/usr/bin/env bash
# ==============================================================================
# Aegis Claims Platform - Stop Backend Services
# Gracefully stops all Aegis instances tracked in logs/*.pid or listening on
# known Aegis ports (9000, 8080-8088), without killing unrelated processes.
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "Stopping Aegis backend microservice instances..."

shopt -s nullglob
pid_files=(logs/*.pid)
shopt -u nullglob

stop_pid() {
  local pid="$1"
  local svc_desc="$2"

  if [ -z "$pid" ] || ! kill -0 "$pid" 2>/dev/null; then
    return 0
  fi

  local cmd
  cmd=$(ps -p "$pid" -o command= 2>/dev/null || true)
  # Verify that the process belongs to Aegis java application
  if echo "$cmd" | grep -q "aegis\|target/.*\.jar\|spring"; then
    echo "Stopping $svc_desc (PID $pid)..."
    kill -TERM "$pid" 2>/dev/null || true

    # Wait up to 10 seconds for graceful termination
    for i in {1..10}; do
      if ! kill -0 "$pid" 2>/dev/null; then
        break
      fi
      sleep 1
    done

    # If still running after grace period, terminate
    if kill -0 "$pid" 2>/dev/null; then
      echo "Process $pid did not exit gracefully, sending SIGKILL..."
      kill -9 "$pid" 2>/dev/null || true
    fi
  else
    echo "Warning: PID $pid does not appear to be an Aegis service process (Command: $cmd). Skipping."
  fi
}

# 1. Stop by PID files
for pidfile in "${pid_files[@]}"; do
  if [ -f "$pidfile" ]; then
    pid=$(cat "$pidfile" 2>/dev/null || true)
    service=$(basename "$pidfile" .pid)
    stop_pid "$pid" "$service"
    rm -f "$pidfile"
  fi
done

# 2. Check all Aegis target ports to ensure no orphaned instances remain
aegis_ports=(9000 8080 8081 8082 8083 8084 8085 8086 8087 8088 8089)
for port in "${aegis_ports[@]}"; do
  listening_pid=$(lsof -ti :"$port" -sTCP:LISTEN 2>/dev/null || true)
  if [ -n "$listening_pid" ]; then
    stop_pid "$listening_pid" "Port $port listener"
  fi
done

echo "Aegis backend shutdown sequence completed."
