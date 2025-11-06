-- QC for template_db.clean_transactions
-- Run with:
--   docker compose exec -T database mariadb -uroot -ppwd < database/scripts/qc_clean.sql

-- 0) Ensure computed column exists (idempotent)
ALTER TABLE template_db.clean_transactions
  ADD COLUMN IF NOT EXISTS Revenue DECIMAL(12,2)
  GENERATED ALWAYS AS (Quantity * UnitPrice) STORED;

SELECT '=== 0a) Schema check (Revenue should be STORED GENERATED) ===' AS section;
DESCRIBE template_db.clean_transactions;

SELECT '=== 0b) Revenue parity check (must match) ===' AS section;
SELECT
  ROUND(SUM(Revenue),2)            AS sum_revenue_column,
  ROUND(SUM(Quantity*UnitPrice),2) AS sum_revenue_expr,
  CASE
    WHEN ROUND(SUM(Revenue),2) = ROUND(SUM(Quantity*UnitPrice),2)
    THEN 'OK'
    ELSE 'MISMATCH'
  END AS status
FROM template_db.clean_transactions;

SELECT '=== 0c) Sample rows (sanity) ===' AS section;
SELECT Quantity, UnitPrice, Revenue
FROM template_db.clean_transactions
LIMIT 5;

-- 1) Size & range (now using Revenue)
SELECT '=== 1) clean: size & range ===' AS section;
SELECT
  COUNT(*) AS clean_rows,
  MIN(InvoiceDate) AS min_dt,
  MAX(InvoiceDate) AS max_dt,
  ROUND(SUM(Revenue),2) AS net_revenue
FROM template_db.clean_transactions;

-- 2) Customer coverage
SELECT '=== 2) clean: customer coverage ===' AS section;
SELECT
  SUM(CustomerID IS NULL) AS null_customers,
  COUNT(DISTINCT CustomerID) AS distinct_customers
FROM template_db.clean_transactions;

-- 3) Country mix (top 10)
SELECT '=== 3) clean: country mix (top 10) ===' AS section;
SELECT Country, COUNT(*) AS row_count, ROUND(SUM(Revenue),2) AS revenue
FROM template_db.clean_transactions
GROUP BY Country
ORDER BY row_count DESC
LIMIT 10;

-- 4) Top products by revenue (top 10)
SELECT '=== 4) clean: top products by revenue (top 10) ===' AS section;
SELECT StockCode, ROUND(SUM(Revenue),2) AS revenue
FROM template_db.clean_transactions
GROUP BY StockCode
ORDER BY revenue DESC
LIMIT 10;

-- 5) Daily revenue (first 10 days)
SELECT '=== 5) clean: daily revenue (first 10 days) ===' AS section;
SELECT DATE(InvoiceDate) AS d, ROUND(SUM(Revenue),2) AS revenue
FROM template_db.clean_transactions
GROUP BY DATE(InvoiceDate)
ORDER BY d
LIMIT 10;

-- 6) Sanity extremes (on inputs)
SELECT '=== 6) clean: sanity extremes ===' AS section;
SELECT
  MIN(UnitPrice) AS min_price, MAX(UnitPrice) AS max_price,
  MIN(Quantity)  AS min_qty,   MAX(Quantity)  AS max_qty
FROM template_db.clean_transactions;