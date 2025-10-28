#!/bin/bash

# Navigate to the frontend directory
FRONTEND_DIR="$(dirname "$0")/../frontend"
cd "$FRONTEND_DIR" || { echo "Frontend directory not found!"; exit 1; }

# Run Prettier
 echo "Running Prettier..."
 npx --yes prettier --check .

# Run ESLint
echo "Running ESLint..."
npx --yes eslint .