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

# Install dependencies INCLUDING DEV DEPENDENCIES (pytest)
RUN poetry install --no-interaction --no-ansi --no-root  # REMOVE --only main

# Copy the application code AND TESTS
COPY DataIngestor.py .
COPY tests/ ./tests/
COPY data/ ./data/ 

# Install the project itself
RUN poetry install --no-interaction --no-ansi --only-root

# Run the ingester
CMD ["python", "-m", "DataIngestor"]