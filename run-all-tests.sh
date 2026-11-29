#!/bin/bash
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "######################################################################"
echo "  AEGIS CLAIMS SYSTEM — COMPREHENSIVE TEST SUITE RUNNER              "
echo "######################################################################"

# 1. Run AI Orchestrator Tests
echo ""
echo ">>> [1/3] Running AI Orchestrator Pytest Suite..."
bash "$DIR/run-ai-tests.sh"

# 2. Run OTP Service Tests
echo ""
echo ">>> [2/3] Running OTP Service JUnit Suite..."
bash "$DIR/run-otp-tests.sh"

# 3. Run Frontend Tests
echo ""
echo ">>> [3/3] Running Frontend Vitest Suite..."
bash "$DIR/run-frontend-tests.sh"

echo ""
echo "######################################################################"
echo "  ALL AEGIS TEST SUITES PASSED SUCCESSFULLY (100% PASS RATE)          "
echo "######################################################################"
