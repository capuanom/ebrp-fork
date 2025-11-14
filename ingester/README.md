# Ingester

Minimal documentation for working with the ingester

### Development

To run the ingester:

```bash
docker compose build

# Runs the ingester once
docker compose run ingester

# Watch the ingester (development mode)
docker compose watch
```
#### Database Scripts

1. clean_build.sql
	•	Rebuilds the deduped and validated table.
	•	Adds a precomputed revenue metric.
	•	Creates a read-only table named v_clean_transactions (separate from raw_transactions).


Rebuild using clean table by running:
docker compose exec -T database mariadb -uroot -ppwd < database/scripts/clean_build.sql

2. qc_clean.sql
	•	Automatically verifies data consistency.
	•	Ensures metrics are correctly computed.


Check Schema -- To view the schema of the clean table:
docker compose exec -T database mariadb -uroot -ppwd -e "
DESCRIBE template_db.clean_transactions;
"

##### Makefile commands
Or use the Makefile which is much simpler. Instructions are in the file but I also included them here:
# === EBRP Data Pipeline ===
# Usage examples:
#   make clean-build       # rebuild clean_transactions from raw
#   make qc                # run quality checks (qc_clean.sql)
#   make rebuild-all       # full clean + QC check
#   make inspect           # quick schema & sample check
# make aggregate-rfm
Builds the rfm_aggregates table (grouped by customer, time, and country).
# make rfm-verify
Checks aggregate coverage and revenue totals for sanity.
# make rfm-slice COUNTRY="UK" YEAR=2011 MONTH=12
Views a filtered subset of the aggregated data.



###### To run tests, run make test-quality. Run make coverage to include coverage
This checks the following:
	•	clean_transactions exists and Revenue is a STORED GENERATED column
	•	No nulls in required columns
	•	No non-positive Quantity/UnitPrice
	•	No duplicates under the dedupe key
	•	SUM(Revenue) matches SUM(Quantity*UnitPrice)
	•	rfm_aggregates passes basic integrity checks

sql_scripts_test.py is for the sql scripts
*_test.py is for the ingester