# === EBRP Data Pipeline ===
# Usage examples:
#   make clean-build            # rebuild clean_transactions from raw
#   make qc                     # run quality checks (qc_clean.sql)
#   make rebuild-all            # full clean + QC check
#   make inspect                # quick schema & sample check
#
#   make aggregate-rfm          # build monthly customer aggregates for RFM
#   make rfm-verify             # quick checks over rfm_aggregates
#   make rfm-slice COUNTRY="United Kingdom" YEAR=2011 MONTH=12  # filter slice

DB_CMD = docker compose exec -T database mariadb -uroot -ppwd

# Default slice parameters (can be overridden on the command line)
COUNTRY ?= United Kingdom
YEAR    ?= 2011
MONTH   ?= 12

.PHONY: clean-build qc rebuild-all inspect aggregate-rfm rfm-verify rfm-slice

# 1 Rebuild clean table from raw
clean-build:
	@echo "Rebuilding clean_transactions table..."
	$(DB_CMD) < database/scripts/clean_build.sql
	@echo "Done rebuilding clean_transactions."

# 2 Run QC script to validate cleaned data
qc:
	@echo "Running QC checks..."
	$(DB_CMD) < database/scripts/qc_clean.sql
	@echo "QC check completed."

# 3 Combined run: rebuild + QC
rebuild-all: clean-build qc
	@echo "Full rebuild and QC complete."

# 4 Inspect schema & sample rows
inspect:
	@echo "Table schema:"
	$(DB_CMD) -e "DESCRIBE template_db.clean_transactions;"
	@echo ""
	@echo "Sample data:"
	$(DB_CMD) -e "SELECT Quantity, UnitPrice, Revenue FROM template_db.clean_transactions LIMIT 5;"

# 5 Build monthly customer aggregates for RFM
aggregate-rfm:
	@echo "Building rfm_aggregates..."
	$(DB_CMD) < database/scripts/aggregate_rfm.sql
	@echo "rfm_aggregates built."

# 6 Quick verification of aggregates
rfm-verify:
	@echo "Verifying rfm_aggregates coverage and totals..."
	$(DB_CMD) -e "SELECT COUNT(*) AS row_count, MIN(Year) AS min_year, MAX(Year) AS max_year FROM template_db.rfm_aggregates;"
	$(DB_CMD) -e "SELECT Country, Year, Month, COUNT(DISTINCT CustomerID) AS customers, ROUND(SUM(total_revenue),2) AS revenue FROM template_db.rfm_aggregates GROUP BY Country, Year, Month ORDER BY Year, Month, revenue DESC LIMIT 10;"

# 7 Slice of aggregates by location and period (override COUNTRY/YEAR/MONTH as needed)
rfm-slice:
	@echo "Slice for COUNTRY='$(COUNTRY)', YEAR=$(YEAR), MONTH=$(MONTH)..."
	$(DB_CMD) -e "SELECT CustomerID, Country, Year, Month, invoice_count, line_count, total_quantity, ROUND(total_revenue,2) AS total_revenue, first_purchase, last_purchase FROM template_db.rfm_aggregates WHERE Country='$(COUNTRY)' AND Year=$(YEAR) AND Month=$(MONTH) ORDER BY total_revenue DESC LIMIT 20;"

.PHONY: test-quality

# 8 Run automated data-quality checks (unit-style)
# Run database-integrated quality tests (now via pytest)
test-quality:
	@echo "Running data-quality tests..."
	docker compose run --rm ingester pytest -q ingester/tests

# Run all unit tests
test:
	@echo "Running unit tests..."
	docker compose run --rm ingester pytest -q

# Run coverage report
coverage:
	@echo "Running tests with coverage..."
	docker compose run --rm ingester pytest --cov=ingester --cov-report=term-missing

# Run tests that validate the SQL scripts themselves
test-sql:
	@echo "Running SQL script tests..."
	docker compose run --rm ingester pytest -q ingester/tests/sql_scripts_test.py