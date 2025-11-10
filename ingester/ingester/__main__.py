# ingester/__main__.py
import os
import sys
import argparse
import hashlib
from datetime import datetime
from typing import Iterator, List, Iterable, Set

import pandas as pd
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import ProgrammingError  # <-- add this

from openpyxl import load_workbook

# ---------- DDL ----------
DDL_RAW = """
CREATE TABLE IF NOT EXISTS raw_transactions (
  ingest_id   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  InvoiceNo   VARCHAR(20),
  StockCode   VARCHAR(20),
  Description TEXT,
  Quantity    INT,
  InvoiceDate DATETIME,
  UnitPrice   DECIMAL(10,2),
  CustomerID  VARCHAR(20),
  Country     VARCHAR(64),
  row_hash    CHAR(40) NOT NULL,
  source_file VARCHAR(255),
  source_row  INT,
  ingested_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (ingest_id),
  UNIQUE KEY uq_row_hash (row_hash),
  KEY idx_invoice_date (InvoiceDate),
  KEY idx_customer (CustomerID),
  KEY idx_stock (StockCode)
);
"""

def ensure_table(engine: Engine) -> None:
    with engine.begin() as conn:
        conn.execute(text(DDL_RAW))

# ---- Raw schema (matches setup.sql) ----
RAW_COLUMNS = [
    "InvoiceNo", "StockCode", "Description", "Quantity",
    "InvoiceDate", "UnitPrice", "CustomerID", "Country"
]

# near the top
EXCEL_RENAME = {
    "Invoice": "InvoiceNo",
    "Price": "UnitPrice",
    "Customer ID": "CustomerID",   # <-- add this
    "Customer Id": "CustomerID",   # optional safety
}

def to_raw_schema(df: pd.DataFrame) -> pd.DataFrame:
    # Normalize column names: strip, collapse internal spaces
    df.columns = [(" ".join(str(c).split())).strip() for c in df.columns]
    df = df.rename(columns=EXCEL_RENAME)

    # Ensure required columns exist & order them
    for c in RAW_COLUMNS:
        if c not in df.columns:
            df[c] = pd.NA
    df = df[RAW_COLUMNS]

    # Trim textual fields
    for c in ["InvoiceNo", "StockCode", "Description", "CustomerID", "Country"]:
        df[c] = df[c].astype("string").str.strip()

    # Types
    df["Quantity"]   = pd.to_numeric(df["Quantity"], errors="coerce").astype("Int64")
    df["UnitPrice"]  = pd.to_numeric(df["UnitPrice"], errors="coerce")
    df["InvoiceDate"] = pd.to_datetime(df["InvoiceDate"], errors="coerce")

    return df.dropna(how="all", subset=RAW_COLUMNS)

# -------- DB --------
def get_engine() -> Engine:
    host = os.getenv("DB_HOST", "database")
    port = os.getenv("DB_PORT", "3306")
    user = os.getenv("DB_USER", "root")
    password = os.getenv("DB_PASSWORD", "pwd")       # default to your compose value
    db = os.getenv("DB_NAME", "template_db")         # default to your compose value
    url = f"mysql+pymysql://{user}:{password}@{host}:{port}/{db}"
    return create_engine(url, pool_pre_ping=True, future=True)

# -------- Hashing / Dedupe --------
def compute_row_hash(df: pd.DataFrame) -> pd.Series:
    def _join(row):
        parts = []
        for c in RAW_COLUMNS:
            v = row[c]
            parts.append("" if pd.isna(v) else str(v))
        return "|".join(parts)
    return df.apply(lambda r: hashlib.sha1(_join(r).encode("utf-8")).hexdigest(), axis=1)

def chunked(iterable: Iterable, size: int) -> Iterator[list]:
    buf = []
    for x in iterable:
        buf.append(x)
        if len(buf) >= size:
            yield buf
            buf = []
    if buf:
        yield buf

def fetch_existing_hashes(engine: Engine, hashes: List[str]) -> Set[str]:
    """Return the subset of hashes that already exist in raw_transactions.
       Safe even if the table doesn't exist yet (returns empty set)."""
    if not hashes:
        return set()
    try:
        existing: Set[str] = set()
        with engine.begin() as conn:
            for batch in chunked(hashes, 1000):
                placeholders = ",".join(f":h{i}" for i in range(len(batch)))
                q = text(f"SELECT row_hash FROM raw_transactions WHERE row_hash IN ({placeholders})")
                params = {f"h{i}": h for i, h in enumerate(batch)}
                rows = conn.execute(q, params).fetchall()
                existing.update(r[0] for r in rows)
        return existing
    except ProgrammingError as e:
        # 1146: table doesn't exist yet — treat as empty
        if "1146" in str(e):
            return set()
        raise

# -------- Excel streaming --------
def stream_excel_chunks(xlsx_path: str, sheet_name: str, chunk_rows: int) -> Iterator[pd.DataFrame]:
    wb = load_workbook(filename=xlsx_path, read_only=True, data_only=True)
    if sheet_name not in wb.sheetnames:
        wb.close()
        raise ValueError(f"Sheet '{sheet_name}' not found. Available: {wb.sheetnames}")
    ws = wb[sheet_name]

    rows_iter = ws.iter_rows(values_only=True)
    header = None
    for row in rows_iter:
        if row and any(cell is not None for cell in row):
            header = [str(c).strip() if c is not None else "" for c in row]
            break
    if header is None:
        wb.close()
        raise ValueError(f"No header row found in sheet '{sheet_name}'")

    batch = []
    start_row_number = 1  # first data row is 1 (after header)
    for idx, row in enumerate(rows_iter, start=1):
        if not row or all(c is None for c in row):
            continue
        batch.append(row)
        if len(batch) >= chunk_rows:
            df = pd.DataFrame(batch, columns=header)
            df.insert(0, "_source_row", range(start_row_number, start_row_number + len(df)))
            yield df
            start_row_number += len(df)
            batch = []

    if batch:
        df = pd.DataFrame(batch, columns=header)
        df.insert(0, "_source_row", range(start_row_number, start_row_number + len(df)))
        yield df

    wb.close()

# -------- Cleaning / Mapping --------
def to_raw_schema(df: pd.DataFrame) -> pd.DataFrame:
    df.columns = [c.strip() for c in df.columns]
    df = df.rename(columns=EXCEL_RENAME)

    for c in RAW_COLUMNS:
        if c not in df.columns:
            df[c] = pd.NA
    df = df[RAW_COLUMNS]

    for c in ["InvoiceNo", "StockCode", "Description", "CustomerID", "Country"]:
        df[c] = df[c].astype("string").str.strip()

    df["Quantity"]   = pd.to_numeric(df["Quantity"], errors="coerce").astype("Int64")
    df["UnitPrice"]  = pd.to_numeric(df["UnitPrice"], errors="coerce")
    # `infer_datetime_format` is deprecated; default parser is fine
    df["InvoiceDate"] = pd.to_datetime(df["InvoiceDate"], errors="coerce")

    return df.dropna(how="all", subset=RAW_COLUMNS)

# -------- Load --------
def insert_chunk(engine: Engine, df: pd.DataFrame, table: str) -> int:
    if df.empty:
        return 0
    with engine.begin() as conn:
        df.to_sql(table, conn, if_exists="append", index=False,
                  method="multi", chunksize=min(1000, len(df)))
    return len(df)

def load_excel_file(xlsx_path: str, table: str, chunk_rows: int, only_sheet: str = None):
    engine = get_engine()
    ensure_table(engine)  # <-- ensure table exists BEFORE dedupe check

    wb = load_workbook(filename=xlsx_path, read_only=True, data_only=True)
    sheets = [only_sheet] if only_sheet else wb.sheetnames
    wb.close()

    total_inserted = 0
    src_file = os.path.basename(xlsx_path)

    for sheet in sheets:
        print(f"Processing file={src_file} sheet={sheet} ...")
        for raw in stream_excel_chunks(xlsx_path, sheet, chunk_rows):
            df = to_raw_schema(raw.drop(columns=["_source_row"], errors="ignore"))

            df["source_file"] = src_file
            df["source_row"]  = raw["_source_row"].astype("Int64")
            df["ingested_at"] = pd.Timestamp(datetime.utcnow())

            df["row_hash"] = compute_row_hash(df)
            df = df.drop_duplicates(subset=["row_hash"])

            existing = fetch_existing_hashes(engine, df["row_hash"].tolist())
            if existing:
                df = df[~df["row_hash"].isin(existing)]

            inserted = insert_chunk(engine, df, table)
            total_inserted += inserted
            print(f"  + inserted {inserted:,} rows (running total {total_inserted:,})")

    print(f"Done. Loaded {total_inserted:,} rows from {src_file} into `{table}`.")

# -------- CLI --------
def main(argv=None):
    p = argparse.ArgumentParser(description="Stream-ingest large Excel (Online Retail II) into raw_transactions")
    p.add_argument("--excel", required=True, help="Path to .xlsx file")
    p.add_argument("--table", default="raw_transactions", help="Target table name")
    p.add_argument("--chunk-rows", type=int, default=50000, help="Rows per chunk (default 50k)")
    p.add_argument("--sheet", default=None, help="Optional: only this sheet name")
    args = p.parse_args(argv)

    load_excel_file(args.excel, args.table, args.chunk_rows, args.sheet)

if __name__ == "__main__":
    sys.exit(main())