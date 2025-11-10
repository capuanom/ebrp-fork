CREATE TABLE IF NOT EXISTS raw_transactions (
  ingest_id     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  InvoiceNo     VARCHAR(20),
  StockCode     VARCHAR(20),
  Description   TEXT,
  Quantity      INT,
  InvoiceDate   DATETIME,
  UnitPrice     DECIMAL(10,2),
  CustomerID    VARCHAR(20),
  Country       VARCHAR(64),
  -- lineage & dedupe
  row_hash      CHAR(40) NOT NULL,
  source_file   VARCHAR(255),
  source_row    INT,
  ingested_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (ingest_id),
  UNIQUE KEY uq_row_hash (row_hash),
  KEY idx_invoice_date (InvoiceDate),
  KEY idx_customer (CustomerID),
  KEY idx_stock (StockCode)
);