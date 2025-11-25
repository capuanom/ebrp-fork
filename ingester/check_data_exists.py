#!/usr/bin/env python3

## Check if data already exists in the database.
import os
import sys
import time
from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError
from sqlalchemy.engine import Engine
from sqlalchemy import inspect


def build_db_url():
    ## Build SQLAlchemy DB URL from environment variables.
    db_host = os.getenv('DB_HOST', 'localhost')
    db_port = os.getenv('DB_PORT', '3306')
    db_database = os.getenv('DB_DATABASE', 'template_db')
    db_user = os.getenv('DB_USER', 'root')
    db_password = os.getenv('DB_PASSWORD', 'pwd')

    # Uses mysql and mysqlconnector
    return f"mysql+mysqlconnector://{db_user}:{db_password}@{db_host}:{db_port}/{db_database}"


def wait_for_database(max_retries=30, retry_delay=2) -> Engine | None:

    db_url = build_db_url()

    for attempt in range(max_retries):
        try:
            print(f"Connecting to database (attempt {attempt + 1}/{max_retries})...")
            engine = create_engine(db_url)

            # Test a simple connection
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
                print("Successfully connected to database!")
                return engine

        except OperationalError as e:
            print(f"Connection error: {e}")
            if attempt < max_retries - 1:
                print(f"Retrying in {retry_delay} seconds...")
                time.sleep(retry_delay)

    print("Failed to connect to database after all retries.")
    return None


def check_data_exists() -> bool:

    engine = wait_for_database()

    if not engine:
        print("Could not connect to database. Skipping ingestion.")
        return True

    inspector = inspect(engine)

    # Check if table exists
    tables = inspector.get_table_names()
    if "raw_transactions" not in tables:
        print("Table 'raw_transactions' does not exist. Need to run ingestion.")
        return False

    # Check row count
    try:
        with engine.connect() as conn:
            result = conn.execute(text("SELECT COUNT(*) FROM raw_transactions"))
            row_count = result.scalar()

        if row_count > 0:
            print(f"Database already contains {row_count} rows. Skipping ingestion.")
            return True
        else:
            print("Database tables exist but are empty. Running ingestion.")
            return False

    except OperationalError as e:
        print(f"Error checking database: {e}")
        return False  # Run ingestion to be safe


if __name__ == "__main__":
    data_exists = check_data_exists()
    sys.exit(0 if data_exists else 1)
