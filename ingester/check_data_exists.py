#!/usr/bin/env python3
"""
Check if data already exists in the database.
Only run ingestion if tables are empty.
"""
import os
import sys
import time
import mysql.connector
from mysql.connector import Error

def wait_for_database(max_retries=30, retry_delay=2):
    """Wait for database to be ready."""
    db_host = os.getenv('DB_HOST', 'localhost')
    db_port = int(os.getenv('DB_PORT', '3306'))
    db_database = os.getenv('DB_DATABASE', 'template_db')
    db_user = os.getenv('DB_USER', 'root')
    db_password = os.getenv('DB_PASSWORD', 'pwd')
    
    for attempt in range(max_retries):
        try:
            print(f"Connecting to database (attempt {attempt + 1}/{max_retries})...")
            connection = mysql.connector.connect(
                host=db_host,
                port=db_port,
                database=db_database,
                user=db_user,
                password=db_password,
                connection_timeout=10
            )
            
            if connection.is_connected():
                print("Successfully connected to database!")
                return connection
                
        except Error as e:
            print(f"Connection error: {e}")
            if attempt < max_retries - 1:
                print(f"Retrying in {retry_delay} seconds...")
                time.sleep(retry_delay)
    
    print("Failed to connect to database after all retries.")
    return None

def check_data_exists():
    """
    Check if data already exists in the database.
    Returns: True if data exists (skip ingestion), False if empty (run ingestion)
    """
    connection = wait_for_database()
    
    if not connection:
        print("Could not connect to database. Skipping ingestion.")
        return True  # Skip ingestion if can't connect
    
    try:
        cursor = connection.cursor()
        
        # Check if raw_transactions table exists and has data
        cursor.execute("""
            SELECT COUNT(*) 
            FROM information_schema.tables 
            WHERE table_schema = DATABASE() 
            AND table_name = 'raw_transactions'
        """)
        table_exists = cursor.fetchone()[0] > 0
        
        if not table_exists:
            print("Table 'raw_transactions' does not exist. Need to run ingestion.")
            cursor.close()
            connection.close()
            return False
        
        # Check if table has data
        cursor.execute("SELECT COUNT(*) FROM raw_transactions")
        row_count = cursor.fetchone()[0]
        
        cursor.close()
        connection.close()
        
        if row_count > 0:
            print(f"Database already contains {row_count} rows. Skipping ingestion.")
            return True
        else:
            print("Database tables exist but are empty. Running ingestion.")
            return False
            
    except Error as e:
        print(f"Error checking database: {e}")
        try:
            if connection.is_connected():
                connection.close()
        except:
            pass
        return False  # Run ingestion on error to be safe

if __name__ == "__main__":
    data_exists = check_data_exists()
    sys.exit(0 if data_exists else 1)  # Exit 0 if data exists (skip), 1 if not (run)
