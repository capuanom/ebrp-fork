# Use Python 3.11 Slim as the base image
FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && \
  apt-get install -y --no-install-recommends \
  gcc \
  && rm -rf /var/lib/apt/lists/*

# Install Poetry
RUN pip install --no-cache-dir poetry==1.7.1

# Copy poetry configuration files
COPY pyproject.toml ./

# Configure poetry to not create virtual environments (not needed in container)
RUN poetry config virtualenvs.create false

# Install dependencies
RUN poetry install --no-interaction --no-ansi --no-root 

# Copy the application code
COPY DataIngestor.py .
COPY check_data_exists.py .
COPY tests/ ./tests/
COPY data/ ./data/ 

# Install the project itself
RUN poetry install --no-interaction --no-ansi --only-root

# Create entrypoint script for conditional ingestion
RUN echo '#!/bin/bash\n\
echo "Checking if data already exists in database..."\n\
if python check_data_exists.py; then\n\
  echo "Data already exists. Skipping ingestion."\n\
else\n\
  echo "Database is empty. Running data ingestion..."\n\
  python -m DataIngestor\n\
  echo "Data ingestion completed!"\n\
fi\n\
' > /app/entrypoint.sh && chmod +x /app/entrypoint.sh

# Run the conditional ingester
CMD ["/app/entrypoint.sh"]
