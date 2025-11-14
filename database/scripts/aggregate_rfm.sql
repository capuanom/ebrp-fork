-- Build customer-level aggregates for RFM modeling
-- Run with:
-- docker compose exec -T database mariadb -uroot -ppwd < database/scripts/aggregate_rfm.sql

DROP TABLE IF EXISTS template_db.rfm_aggregates;

CREATE TABLE template_db.rfm_aggregates AS
SELECT
  CustomerID,
  Country,
  YEAR(InvoiceDate)  AS Year,
  MONTH(InvoiceDate) AS Month,
  COUNT(DISTINCT InvoiceNo)       AS invoice_count,
  COUNT(*)                        AS line_count,
  SUM(Quantity)                   AS total_quantity,
  ROUND(SUM(Revenue),2)           AS total_revenue,
  MAX(InvoiceDate)                AS last_purchase,
  MIN(InvoiceDate)                AS first_purchase
FROM template_db.clean_transactions
WHERE CustomerID IS NOT NULL
GROUP BY CustomerID, Country, YEAR(InvoiceDate), MONTH(InvoiceDate);

CREATE INDEX idx_rfm_customer ON template_db.rfm_aggregates (CustomerID);
CREATE INDEX idx_rfm_country  ON template_db.rfm_aggregates (Country);
CREATE INDEX idx_rfm_period   ON template_db.rfm_aggregates (Year, Month);