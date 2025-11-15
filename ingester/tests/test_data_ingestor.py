import pytest
import pandas as pd
from unittest.mock import patch, MagicMock
from DataIngestor import DataIngestor, RawData, CleanData

# ------------------------------------
# TEST: manual_date_parse()
# ------------------------------------
def test_manual_date_parse_valid():
    ingestor = DataIngestor("sqlite:///:memory:")
    result = ingestor.manual_date_parse("2010-10-27 12:19:00")

    assert result == {
        'year': 2010,
        'month': 10,
        'day': 27,
        'time': 1219
    }


def test_manual_date_parse_invalid():
    ingestor = DataIngestor("sqlite:///:memory:")
    result = ingestor.manual_date_parse("NOT_A_DATE")

    assert result is None


# ------------------------------------
# TEST: process_row_for_raw()
# ------------------------------------
def test_process_row_for_raw():
    ingestor = DataIngestor("sqlite:///:memory:")

    row = {
        "Invoice": "A123",
        "StockCode": "S01",
        "Description": "Test item",
        "Quantity": 10,
        "InvoiceDate": "2010-10-27 12:19:00",
        "Price": 2.5,
        "Customer ID": 1234,
        "Country": "Canada",
    }

    result = ingestor.process_row_for_raw(row)

    assert result["Invoice"] == "A123"
    assert result["CustomerID"] == 1234
    assert result["Price"] == 2.5


# ------------------------------------
# TEST: process_row_for_clean()
# ------------------------------------
def test_process_row_for_clean():
    ingestor = DataIngestor("sqlite:///:memory:")

    row = {
        "Invoice": "A123",
        "StockCode": "S01",
        "Description": "Test item",
        "Quantity": 10,
        "InvoiceDate": "2010-10-27 12:19:00",
        "Price": 2.5,
        "Customer ID": 1234,
        "Country": "Canada",
    }

    result = ingestor.process_row_for_clean(row)

    assert result["Year"] == 2010
    assert result["Month"] == 10
    assert result["Day"] == 27
    assert result["Time"] == 1219


def test_process_row_for_clean_bad_date():
    ingestor = DataIngestor("sqlite:///:memory:")

    row = {
        "Invoice": "A123",
        "StockCode": "S01",
        "Description": "Test item",
        "Quantity": 10,
        "InvoiceDate": "NOT A DATE",
        "Price": 2.5,
        "Customer ID": 1234,
        "Country": "Canada",
    }

    result = ingestor.process_row_for_clean(row)

    assert result is None


# ------------------------------------
# TEST: ingest_data() end-to-end (mocked)
# NO real Excel, NO real DB, NO disk writes
# ------------------------------------
@patch("DataIngestor.pd.read_excel")
@patch("DataIngestor.pd.DataFrame.to_sql")
def test_ingest_data_mocked(to_sql_mock, read_excel_mock):
    # --- Fake sheet data ---
    fake_df = pd.DataFrame([
        {
            "Invoice": "1",
            "StockCode": "A1",
            "Description": "Item",
            "Quantity": 1,
            "InvoiceDate": "2010-10-27 12:19:00",
            "Price": 9.99,
            "Customer ID": 111,
            "Country": "UK"
        }
    ])

    read_excel_mock.return_value = {"Sheet1": fake_df}

    ingestor = DataIngestor("sqlite:///:memory:")

    result = ingestor.ingest_data()

    assert result is True
    assert read_excel_mock.called
    assert to_sql_mock.call_count == 2   # raw + clean tables
