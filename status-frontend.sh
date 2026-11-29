#!/bin/bash

PORT=3000
echo "================================================================================"
echo " Aegis Frontend Status Check"
echo "================================================================================"

PID=$(lsof -ti :$PORT 2>/dev/null || true)
if [ -z "$PID" ]; then
  echo "Status:   NOT RUNNING (Port $PORT is inactive)"
  echo "Result:   ERR_CONNECTION_REFUSED on http://localhost:$PORT"
  echo "================================================================================"
  exit 1
fi

HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:$PORT" 2>/dev/null || echo "000")

echo "Port:      $PORT (LISTENING)"
echo "Process:   PID $PID ($(ps -p "$PID" -o comm= 2>/dev/null || echo 'unknown'))"
echo "HTTP Resp: $HTTP_CODE"

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "304" ]; then
  echo "Health:    UP & AVAILABLE"
  echo "URL:       http://localhost:$PORT"
  echo "================================================================================"
  exit 0
else
  echo "Health:    PORT OPEN BUT UNEXPECTED HTTP STATUS $HTTP_CODE"
  echo "================================================================================"
  exit 2
fi
