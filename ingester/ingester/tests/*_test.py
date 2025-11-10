# ingester/tests/test_unit.py
import sys
import subprocess
import pandas as pd
from pathlib import Path
from openpyxl import Workbook

from ingester.__main__ import (
    to_raw_schema,
    compute_row_hash,
    chunked,
    stream_excel_chunks,
)

# --- to_raw_schema tests ---

def test_to_raw_schema_renames_trims_and_types():
    df = pd.DataFrame([{
        "Invoice": " 10001 ",            # -> InvoiceNo + trim
        "StockCode": " A123 ",
        "Description": " Widget ",
        "Quantity": "2",                 # -> int
        "InvoiceDate": "2010-01-01 10:00",
        "Price": "3.50",                 # -> UnitPrice (float/decimal)
        "Customer ID": "17841.0",        # rename variant -> CustomerID
        "Country": " United Kingdom "
    }])
    out = to_raw_schema(df)

    # Column order & presence
    assert list(out.columns) == [
        "InvoiceNo", "StockCode", "Description", "Quantity",
        "InvoiceDate", "UnitPrice", "CustomerID", "Country"
    ]

    # Trimming & renaming
    assert out.loc[0, "InvoiceNo"] == "10001"
    assert out.loc[0, "StockCode"] == "A123"
    assert out.loc[0, "Description"] == "Widget"
    assert out.loc[0, "Country"] == "United Kingdom"

    # Type coercions
    assert out.loc[0, "Quantity"] == 2
    assert float(out.loc[0, "UnitPrice"]) == 3.50
    # Datetime parsed
    assert str(out.loc[0, "InvoiceDate"]).startswith("2010-01-01")

def test_to_raw_schema_adds_missing_columns_and_drops_all_null_rows():
    df = pd.DataFrame([
        {"Invoice": "10002", "Price": 1.99},  # minimal row; others filled in
        {}                                     # completely empty -> dropped
    ])
    out = to_raw_schema(df)

    # completely empty row dropped
    assert len(out) == 1

    # all required columns exist
    for col in ["InvoiceNo","StockCode","Description","Quantity",
                "InvoiceDate","UnitPrice","CustomerID","Country"]:
        assert col in out.columns


# --- compute_row_hash tests ---

def test_compute_row_hash_changes_when_any_field_changes():
    base = pd.DataFrame([{
        "InvoiceNo":"1","StockCode":"A","Description":"x",
        "Quantity":1,"InvoiceDate":"2010-01-01","UnitPrice":1.0,
        "CustomerID":"1","Country":"UK"
    }])
    h1 = compute_row_hash(base)[0]

    # Change a single value -> hash must change
    modified = base.copy()
    modified.loc[0,"Quantity"] = 2
    h2 = compute_row_hash(modified)[0]
    assert h1 != h2


# --- chunked tests ---

def test_chunked_yields_expected_groups():
    data = list(range(7))
    chunks = list(chunked(data, 3))
    assert chunks == [[0,1,2],[3,4,5],[6]]


# --- stream_excel_chunks tests (exercise Excel parser path) ---

def test_stream_excel_chunks_reads_header_and_batches(tmp_path: Path):
    # Build a tiny Excel file with a header and 5 rows
    wb = Workbook()
    ws = wb.active
    ws.title = "Sheet1"
    ws.append(["Invoice","StockCode","Description","Quantity","InvoiceDate","Price","CustomerID","Country"])
    ws.append(["10001","A","x",1,"2010-01-01 10:00",2.5,"1","UK"])
    ws.append(["10002","B","y",2,"2010-01-02 11:00",3.0,"2","UK"])
    ws.append(["10003","C","z",3,"2010-01-03 12:00",4.0,"3","UK"])
    ws.append(["10004","D","w",4,"2010-01-04 13:00",5.0,"4","UK"])
    ws.append(["10005","E","v",5,"2010-01-05 14:00",6.0,"5","UK"])

    xlsx = tmp_path / "mini.xlsx"
    wb.save(xlsx)

    # chunk_rows=2 should yield 3 chunks: [2,2,1]
    chunks = list(stream_excel_chunks(str(xlsx), "Sheet1", chunk_rows=2))
    assert len(chunks) == 3
    assert list(chunks[0].columns) == [
        "_source_row","Invoice","StockCode","Description","Quantity","InvoiceDate","Price","CustomerID","Country"
    ]
    # _source_row should start at 1 (after header) and be contiguous within each chunk
    assert chunks[0]["_source_row"].tolist() == [1, 2]
    assert chunks[1]["_source_row"].tolist() == [3, 4]
    assert chunks[2]["_source_row"].tolist() == [5]


# --- CLI smoke test ---

def test_cli_displays_help():
    # Ensures the module entrypoint loads and prints usage/help
    r = subprocess.run([sys.executable, "-m", "ingester", "--help"],
                       capture_output=True, text=True)
    assert r.returncode == 0
    assert "usage" in r.stdout.lower()