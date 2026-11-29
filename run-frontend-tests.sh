#!/bin/bash
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR/frontend"

# Ensure Node 20 is on PATH if installed in nvm
if [ -d "/Users/vybhavswaroop/.nvm/versions/node/v20.20.2/bin" ]; then
  export PATH="/Users/vybhavswaroop/.nvm/versions/node/v20.20.2/bin:$PATH"
fi

echo "=========================================================="
echo " Running AEGIS Frontend Test Suite (Vitest + Testing Lib) "
echo "=========================================================="

npm run test

echo "=========================================================="
echo " AEGIS Frontend Tests Completed Successfully!             "
echo "=========================================================="
