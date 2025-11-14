import os
import pandas as pd
from sqlalchemy import create_engine, Column, Integer, String, Float
from sqlalchemy.orm import sessionmaker, declarative_base

# mapping is in the format of RAW-DATA-COLUMN-NAME : SQL Column name
RAW_DATA_MAPPING = {
    "Invoice": "Invoice",
    "StockCode": "StockCode",
    "Description": "Description",
    "Quantity": "Quantity",
    "InvoiceDate": "InvoiceDate",
    "Price": "Price",
    "Customer ID": "CustomerID",
    "Country": "Country"
}

CLEAN_DATA_MAPPING = {
    "Invoice": "Invoice",
    "StockCode": "StockCode",
    "Description": "Description",
    "Quantity": "Quantity",
    "InvoiceDate": "InvoiceDate",
    "Price": "Price",
    "Customer ID": "CustomerID",
    "Country": "Country"
}

Base = declarative_base()

class RawData(Base):
    __tablename__= 'raw_transactions'
    id = Column(Integer, primary_key=True, autoincrement=True)
    Invoice = Column(String(255))
    StockCode = Column(String(255))
    Description = Column(String)
    Quantity = Column(Integer)
    InvoiceDate = Column(String(255))
    Price = Column(Float)
    CustomerID = Column(Integer)
    Country = Column(String)
    

class CleanData(Base):
    __tablename__= 'clean_transactions'
    id = Column(Integer, primary_key=True, autoincrement=True)
    Invoice = Column(String(255))
    StockCode = Column(String(255))
    Description = Column(String)
    Quantity = Column(Integer)
    Year = Column(Integer)
    Month = Column(Integer)
    Day = Column(Integer)
    Time = Column(Integer)
    Price = Column(Float)
    CustomerID = Column(Integer)
    Country = Column(String)
    

class DataIngestor:
    def __init__(self, db_url):
        self.engine = create_engine(db_url)
        self.Session = sessionmaker(bind=self.engine)
    
    # splitting these in their own functions because it is formatted super weird and its more adaptable to any future sprints he throws at us do it like this without ripping from xlsx the file itself
    def manual_date_parse(self, date_string):
        try:
            # split date and time
            date_part, time_part = str(date_string).split(' ')
            
            # split date parts y/m/d
            year_str, month_str, day_str = date_part.split('-')
            
            # split time parts and make that sweet integer time
            time_parts = time_part.split(':')
            hour_str = time_parts[0]
            minute_str = time_parts[1]
            # ignore seconds cause i hate seconds

            time_int = int(hour_str + minute_str)  # 9:06 becomes 906
            
            return {
                'year': int(year_str),
                'month': int(month_str), 
                'day': int(day_str),
                'time': time_int
            }
        except (ValueError, AttributeError) as e:
            print(f"Error parsing date: {date_string}, Error: {e}")
            return None
    
    def process_row_for_raw(self, row):
        return {
            'Invoice': row['Invoice'],
            'StockCode': row['StockCode'],
            'Description': row['Description'],
            'Quantity': row['Quantity'],
            'InvoiceDate': row['InvoiceDate'],  
            'Price': row['Price'],
            'CustomerID': row['Customer ID'],
            'Country': row['Country']
        }
    
    def process_row_for_clean(self, row):
        date_components = self.manual_date_parse(row['InvoiceDate'])
        
        if not date_components:
            return None
            
        return {
            'Invoice': row['Invoice'],
            'StockCode': row['StockCode'],
            'Description': row['Description'],
            'Quantity': row['Quantity'],
            'Year': date_components['year'],
            'Month': date_components['month'],
            'Day': date_components['day'],
            'Time': date_components['time'],  
            'Price': row['Price'],
            'CustomerID': row['Customer ID'],
            'Country': row['Country']
        }
    
    # Reads the data file and inserts the data into the raw and clean databases by row
    def ingest_data(self):   
        base_dir = os.path.dirname(__file__) 
        excel_file_path = os.path.join(base_dir, "data", "online_retail_II.xlsx")
        print(f"READING FILE: {excel_file_path}")
        
        try:           
            all_sheets = pd.read_excel(excel_file_path, sheet_name=None)
            print(f"Found {len(all_sheets)} sheets: {list(all_sheets.keys())}")                        
            
            all_raw_rows = []
            all_clean_rows = []
            
            for sheet_name, df_sheet in all_sheets.items():
                print(f"Processing sheet: {sheet_name} with {len(df_sheet)} rows")
                
                for _, row in df_sheet.iterrows():
                    raw_data = self.process_row_for_raw(row)
                    if raw_data:
                        all_raw_rows.append(raw_data)
                    
                    clean_data = self.process_row_for_clean(row)
                    if clean_data:
                        all_clean_rows.append(clean_data)
            
            # make the data frames
            raw_df = pd.DataFrame(all_raw_rows)
            clean_df = pd.DataFrame(all_clean_rows)
            
            print(f"Total raw records: {len(raw_df)}")
            print(f"Total clean records: {len(clean_df)}")
            
            # insert the data in chunks so that we dont get a "Got a packet bigger than 'max_allowed_packet' bytes" from mysql
            chunk_size = 10000  # change this number as needed dependent on environment, so if we do transition to the socs db then we can reduce this value, but 10k works rn
            
            print("Inserting raw data in chunks...")
            for i in range(0, len(raw_df), chunk_size):
                chunk = raw_df.iloc[i:i + chunk_size]
                chunk.to_sql('raw_transactions', self.engine, if_exists='append', index=False)
                print(f"Inserted raw chunk {i//chunk_size + 1}/{(len(raw_df)-1)//chunk_size + 1}")
            
            print("Inserting clean data in chunks...")
            for i in range(0, len(clean_df), chunk_size):
                chunk = clean_df.iloc[i:i + chunk_size]
                chunk.to_sql('clean_transactions', self.engine, if_exists='append', index=False)
                print(f"Inserted clean chunk {i//chunk_size + 1}/{(len(clean_df)-1)//chunk_size + 1}")
            
            print("DATA INGESTION COMPLETED")
            return True
            
        except Exception as e:
            print(f"Error during ingestion: {e}")
            return False

# using the methods in an beautifully simple non sql main :)  
def main():
    # Build MySQL connection URL from environment variables
    db_host = os.getenv('DB_HOST', 'database')
    db_port = os.getenv('DB_PORT', '3306') 
    db_database = os.getenv('DB_DATABASE', 'template_db')
    db_user = os.getenv('DB_USER', 'root')
    db_password = os.getenv('DB_PASSWORD', 'pwd')
    
    # MySQL connection URL
    db_url = f"mysql+mysqlconnector://{db_user}:{db_password}@{db_host}:{db_port}/{db_database}"
    
    print(f"Connecting to database: {db_url}")
    
    ingestor = DataIngestor(db_url)
    success = ingestor.ingest_data()
    
    if success:
        print("INGESTION COMPLETED SUCCESSFULLY!")
    else:
        print("INGESTION FAILED!")
        exit(1)

if __name__ == "__main__":
    main()
