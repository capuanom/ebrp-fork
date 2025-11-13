-- Rebuild a curated table from raw, with normalization, filters, and dedupe.
-- Run with:
-- docker compose exec -T database mariadb -uroot -ppwd < database/scripts/clean_build.sql


-- 1) Start fresh
DROP TABLE IF EXISTS template_db.clean_transactions;

-- 2) Create the cleaned table (deduped & normalized)
CREATE TABLE template_db.clean_transactions AS
WITH normalized AS (
  SELECT
    rt.ingest_id,
    rt.InvoiceNo,
    rt.StockCode,
    rt.Description,
    rt.Quantity,
    rt.InvoiceDate,
    rt.UnitPrice,
    -- normalize CustomerID: turn "17841.0" -> "17841"; non-numeric -> NULL
    CASE
      WHEN rt.CustomerID REGEXP '^[0-9]+(\\.0)?$' THEN REPLACE(rt.CustomerID, '.0','')
      ELSE NULL
    END AS CustomerID,
    rt.Country
  FROM template_db.raw_transactions rt
  WHERE
    rt.Quantity > 0
    AND rt.UnitPrice > 0
    AND rt.InvoiceNo NOT LIKE 'C%'       -- drop credit notes
    AND rt.InvoiceDate IS NOT NULL
    AND rt.InvoiceNo IS NOT NULL
    AND rt.StockCode IS NOT NULL
),
dedup AS (
  SELECT
    n.*,
    ROW_NUMBER() OVER (
      PARTITION BY InvoiceNo, StockCode, Quantity, UnitPrice, CustomerID, Country, InvoiceDate
      ORDER BY ingest_id
    ) AS rn
  FROM normalized n
)
SELECT
  InvoiceNo, StockCode, Description, Quantity, InvoiceDate, UnitPrice,
  CustomerID, Country
FROM dedup
WHERE rn = 1;

-- 3) Add computed field for Revenue
ALTER TABLE template_db.clean_transactions
ADD COLUMN IF NOT EXISTS Revenue DECIMAL(12,2)
GENERATED ALWAYS AS (Quantity * UnitPrice) STORED;

-- 4) Helpful indexes for analytics
CREATE INDEX idx_clean_invoice_date ON template_db.clean_transactions (InvoiceDate);
CREATE INDEX idx_clean_customer     ON template_db.clean_transactions (CustomerID);
CREATE INDEX idx_clean_stock        ON template_db.clean_transactions (StockCode);
CREATE INDEX idx_clean_invoice      ON template_db.clean_transactions (InvoiceNo);
CREATE INDEX idx_clean_revenue      ON template_db.clean_transactions (Revenue);

-- 5) A live view with the *same* logic (handy for ad-hoc checks)
CREATE OR REPLACE VIEW template_db.v_clean_transactions AS
SELECT * FROM template_db.clean_transactions;