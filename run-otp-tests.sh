#!/bin/bash
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR/otp-service"

echo "=========================================================="
echo " Running AEGIS OTP Service Test Suite (JUnit 5 + MockMvc) "
echo "=========================================================="

mvn test

echo "=========================================================="
echo " AEGIS OTP Service Tests Completed Successfully!          "
echo "=========================================================="
