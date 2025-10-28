
#!/bin/bash

# Navigate to the backend directory
BACKEND_DIR="$(dirname "$0")/../backend"
cd "$BACKEND_DIR" || { echo "Backend directory not found!"; exit 1; }

# Run PMD
echo "Running PMD..."
./gradlew pmdMain

# Run SpotBugs
echo "Running SpotBugs..."
./gradlew spotbugsMain