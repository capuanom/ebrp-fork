import os
import pymysql

DB_HOST = os.getenv("DB_HOST", "database")
DB_PORT = int(os.getenv("DB_PORT", "3306"))
DB_USER = os.getenv("DB_USER", "root")
DB_PASS = os.getenv("DB_PASSWORD", "pwd")
DB_NAME = os.getenv("DB_DATABASE", "template_db")

SQL_DIR = "/app/sql"  # ./database/scripts mounted here in the ingester container

# ---------- helpers ----------
def _connect():
    return pymysql.connect(
        host=DB_HOST, port=DB_PORT, user=DB_USER, password=DB_PASS, database=DB_NAME
    )

def _exec_many(conn, sql_text: str):
    """
    Execute multiple SQL statements separated by ';'.
    - Skips blank statements and '--' comment-only chunks.
    - Good enough for our scripts (no custom DELIMITER / procedures).
    """
    # Strip BOM if present
    if sql_text and sql_text[0] == "\ufeff":
        sql_text = sql_text[1:]

    # Drop comment-only lines to avoid creating empty chunks
    lines = []
    for raw in sql_text.splitlines():
        line = raw.strip()
        if not line or line.startswith("--"):
            continue
        lines.append(raw)
    compact = "\n".join(lines)

    # Split on ';' and execute non-empty parts
    statements = [s.strip() for s in compact.split(";")]
    with conn.cursor() as cur:
        for stmt in statements:
            if not stmt:
                continue
            cur.execute(stmt)
    conn.commit()

def _run_sql_file(conn, path: str, preface_sql: str | None = None):
    if not os.path.exists(path):
        raise FileNotFoundError(f"SQL file not found: {path}")
    if preface_sql:
        _exec_many(conn, preface_sql)
    with open(path, "r", encoding="utf-8") as f:
        _exec_many(conn, f.read())

def _one(conn, sql: str):
    with conn.cursor() as cur:
        cur.execute(sql)
        return cur.fetchone()[0]

def _exists_table(conn, table: str) -> bool:
    sql = ("SELECT COUNT(*) FROM information_schema.tables "
           "WHERE table_schema=%s AND table_name=%s")
    with conn.cursor() as cur:
        cur.execute(sql, (DB_NAME, table))
        return cur.fetchone()[0] > 0

def _column_extra(conn, table: str, column: str):
    sql = ("SELECT EXTRA FROM information_schema.columns "
           "WHERE table_schema=%s AND table_name=%s AND column_name=%s")
    with conn.cursor() as cur:
        cur.execute(sql, (DB_NAME, table, column))
        row = cur.fetchone()
        return row[0] if row else None

# ---------- tests (file order runs clean -> qc -> aggregate) ----------

def test_clean_build_creates_clean_table_and_generated_revenue():
    """Rebuild clean table and validate generated Revenue & core constraints."""
    path = os.path.join(SQL_DIR, "clean_build.sql")
    with _connect() as conn:
        _run_sql_file(conn, path)

        assert _exists_table(conn, "clean_transactions"), "clean_transactions not created"

        extra = _column_extra(conn, "clean_transactions", "Revenue")
        assert extra and "GENERATED" in extra.upper(), "Revenue must be STORED GENERATED"

        nonpos_qty   = _one(conn, "SELECT SUM(Quantity <= 0) FROM template_db.clean_transactions")
        nonpos_price = _one(conn, "SELECT SUM(UnitPrice <= 0) FROM template_db.clean_transactions")
        assert nonpos_qty == 0
        assert nonpos_price == 0

        lhs = _one(conn, "SELECT ROUND(SUM(Revenue),2) FROM template_db.clean_transactions")
        rhs = _one(conn, "SELECT ROUND(SUM(Quantity*UnitPrice),2) FROM template_db.clean_transactions")
        assert lhs == rhs, "Revenue column != Qty*Price sum"

def test_qc_clean_sql_runs_without_error():
    """Run QC script; ensure it executes and parity holds."""
    path = os.path.join(SQL_DIR, "qc_clean.sql")
    with _connect() as conn:
        _run_sql_file(conn, path)
        lhs = _one(conn, "SELECT ROUND(SUM(Revenue),2) FROM template_db.clean_transactions")
        rhs = _one(conn, "SELECT ROUND(SUM(Quantity*UnitPrice),2) FROM template_db.clean_transactions")
        assert lhs == rhs, "Revenue parity failed after QC script"

def test_aggregate_rfm_build_creates_table_and_indexes():
    """Build rfm_aggregates and validate basic shape and sanity."""
    path = os.path.join(SQL_DIR, "aggregate_rfm.sql")
    with _connect() as conn:
        _run_sql_file(conn, path)

        assert _exists_table(conn, "rfm_aggregates"), "rfm_aggregates not created"

        required_cols = {
            "CustomerID","Country","Year","Month",
            "invoice_count","line_count","total_quantity",
            "total_revenue","last_purchase","first_purchase"
        }
        with conn.cursor() as cur:
            cur.execute("""
                SELECT column_name FROM information_schema.columns
                WHERE table_schema=%s AND table_name='rfm_aggregates'
            """, (DB_NAME,))
            cols = {r[0] for r in cur.fetchall()}
        missing = required_cols - cols
        assert not missing, f"Missing columns in rfm_aggregates: {missing}"

        nrows = _one(conn, "SELECT COUNT(*) FROM template_db.rfm_aggregates")
        assert nrows > 0, "rfm_aggregates is empty"

        negatives = _one(conn, """
          SELECT SUM((invoice_count < 0) OR (line_count < 0) OR
                     (total_quantity < 0) OR (total_revenue < 0))
          FROM template_db.rfm_aggregates
        """)
        assert negatives == 0, "Negative metrics found in rfm_aggregates"

        inverted_dates = _one(conn, """
          SELECT SUM(last_purchase < first_purchase)
          FROM template_db.rfm_aggregates
        """)
        assert inverted_dates == 0, "Found last_purchase < first_purchase"