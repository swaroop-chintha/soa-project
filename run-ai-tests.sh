#!/bin/bash
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR/aegis-ai-orchestrator"

echo "=========================================================="
echo " Running AEGIS AI Orchestrator Test Suite (pytest)       "
echo "=========================================================="

pytest -v

echo "=========================================================="
echo " AEGIS AI Orchestrator Tests Completed Successfully!     "
echo "=========================================================="
