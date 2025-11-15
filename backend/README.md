# Backend API Documentation

## Overview

Spring Boot REST API for retail transaction analytics with RFM (Recency, Frequency, Monetary) analysis capabilities.

## Database Schema

The application connects to the `clean_transactions` table created by the data ingester:

| Column      | Type         | Description                    |
| ----------- | ------------ | ------------------------------ |
| Invoice     | VARCHAR(255) | Invoice number                 |
| StockCode   | VARCHAR(255) | Product stock code             |
| Description | TEXT         | Product description            |
| Quantity    | INTEGER      | Quantity purchased             |
| Year        | INTEGER      | Transaction year               |
| Month       | INTEGER      | Transaction month              |
| Day         | INTEGER      | Transaction day                |
| Time        | INTEGER      | Transaction time (HHMM format) |
| Price       | DOUBLE       | Unit price                     |
| CustomerID  | BIGINT       | Customer identifier            |
| Country     | VARCHAR(255) | Customer country               |

---

## API Endpoints

### Base URL

```
http://localhost:8080/api/rfm
```

---

## 1. Get All Customers with RFM Metrics

Retrieve RFM analysis for all customers in the database with pagination support.

**Endpoint**: `GET /api/rfm/customers`

**Query Parameters**:

- `page` (Integer, optional) - Page number (0-indexed, default: 0)
- `size` (Integer, optional) - Page size (default: 20)

**Response**:

```json
{
  "customers": [
    {
      "customerId": 12345,
      "country": "United Kingdom",
      "recency": 30,
      "frequency": 45,
      "monetary": 5250.75,
      "rfmScore": 5,
      "customerSegment": "Champions"
    },
    ...
  ],
  "totalCustomers": 20,
  "appliedFilters": "None",
  "currentPage": 0,
  "pageSize": 20,
  "totalPages": 200,
  "totalElements": 4000
}
```

**cURL Examples**:

```bash
# Get first page (20 customers)
curl -X GET "http://localhost:8080/api/rfm/customers"

# Get second page
curl -X GET "http://localhost:8080/api/rfm/customers?page=1"

# Get 50 customers per page
curl -X GET "http://localhost:8080/api/rfm/customers?size=50"

# Get page 3 with 10 customers per page
curl -X GET "http://localhost:8080/api/rfm/customers?page=2&size=10"
```

**Using jq for pretty output**:

```bash
curl -s "http://localhost:8080/api/rfm/customers?size=5" | jq '.'
```

**Get pagination metadata only**:

```bash
curl -s "http://localhost:8080/api/rfm/customers" | jq '{currentPage, pageSize, totalPages, totalElements}'
```

---

## 2. Get RFM Metrics for Specific Customer

Retrieve RFM analysis for a single customer by ID.

**Endpoint**: `GET /api/rfm/customer/{customerId}`

**Path Parameters**:

- `customerId` (Long) - Customer ID

**Response**:

```json
{
  "customerId": 12345,
  "country": "United Kingdom",
  "recency": 30,
  "frequency": 45,
  "monetary": 5250.75,
  "rfmScore": 5,
  "customerSegment": "Champions"
}
```

**cURL Examples**:

```bash
# Get customer 13085
curl -X GET http://localhost:8080/api/rfm/customer/13085

# With pretty printing
curl -s http://localhost:8080/api/rfm/customer/13085 | jq '.'

# Check if customer exists (returns 404 if not found)
curl -i http://localhost:8080/api/rfm/customer/99999
```

---

## 3. Calculate RFM with Filters

Calculate RFM metrics with optional country and date range filters, with pagination support.

**Endpoint**: `POST /api/rfm/calculate`

**Query Parameters**:

- `page` (Integer, optional) - Page number (0-indexed, default: 0)
- `size` (Integer, optional) - Page size (default: 20)

**Request Body**:

```json
{
  "country": "United Kingdom",
  "startYear": 2009,
  "startMonth": 12,
  "startDay": 1,
  "endYear": 2010,
  "endMonth": 12,
  "endDay": 31
}
```

**Request Body Parameters** (all optional):

- `country` (String) - Filter by specific country
- `startYear` (Integer) - Start year for date range
- `startMonth` (Integer) - Start month (1-12)
- `startDay` (Integer) - Start day (1-31)
- `endYear` (Integer) - End year for date range
- `endMonth` (Integer) - End month (1-12)
- `endDay` (Integer) - End day (1-31)

**Response**:

```json
{
  "customers": [...],
  "totalCustomers": 20,
  "appliedFilters": "Country: United Kingdom, Date Range: 2009-12-01 to 2010-12-31",
  "currentPage": 0,
  "pageSize": 20,
  "totalPages": 150,
  "totalElements": 3000
}
```

**cURL Examples**:

**Filter by Country Only (with pagination)**:

```bash
curl -X POST "http://localhost:8080/api/rfm/calculate?size=10" \
  -H "Content-Type: application/json" \
  -d '{
    "country": "United Kingdom"
  }'
```

**Filter by Date Range Only**:

```bash
curl -X POST http://localhost:8080/api/rfm/calculate \
  -H "Content-Type: application/json" \
  -d '{
    "startYear": 2009,
    "startMonth": 12,
    "startDay": 1,
    "endYear": 2010,
    "endMonth": 6,
    "endDay": 30
  }'
```

**Filter by Both Country and Date Range with Pagination**:

```bash
curl -X POST "http://localhost:8080/api/rfm/calculate?page=0&size=50" \
  -H "Content-Type: application/json" \
  -d '{
    "country": "France",
    "startYear": 2009,
    "startMonth": 1,
    "startDay": 1,
    "endYear": 2010,
    "endMonth": 12,
    "endDay": 31
  }' | jq '.'
```

**No Filters (All Data, Second Page)**:

```bash
curl -X POST "http://localhost:8080/api/rfm/calculate?page=1&size=20" \
  -H "Content-Type: application/json" \
  -d '{}'
```

---

## 4. Get RFM for Specific Customer with Filters

Calculate RFM metrics for a specific customer with optional filters.

**Endpoint**: `POST /api/rfm/customer/{customerId}`

**Path Parameters**:

- `customerId` (Long) - Customer ID

**Request Body**: Same as endpoint #3

**Response**:

```json
{
  "customerId": 12345,
  "country": "United Kingdom",
  "recency": 25,
  "frequency": 30,
  "monetary": 3200.5,
  "rfmScore": 4,
  "customerSegment": "Loyal Customers"
}
```

**cURL Examples**:

**Customer RFM for Specific Country**:

```bash
curl -X POST http://localhost:8080/api/rfm/customer/12345 \
  -H "Content-Type: application/json" \
  -d '{
    "country": "United Kingdom"
  }' | jq '.'
```

**Customer RFM for Specific Time Period**:

```bash
curl -X POST http://localhost:8080/api/rfm/customer/12345 \
  -H "Content-Type: application/json" \
  -d '{
    "startYear": 2023,
    "startMonth": 1,
    "startDay": 1,
    "endYear": 2023,
    "endMonth": 3,
    "endDay": 31
  }'
```

---

## 5. Get Available Countries

Retrieve list of all countries present in the transaction data.

**Endpoint**: `GET /api/rfm/countries`

**Response**:

```json
[
  "Australia",
  "France",
  "Germany",
  "Spain",
  "United Kingdom",
  ...
]
```

**cURL Examples**:

```bash
# Get all countries
curl -X GET http://localhost:8080/api/rfm/countries

# Pretty print
curl -s http://localhost:8080/api/rfm/countries | jq '.'

# Count number of countries
curl -s http://localhost:8080/api/rfm/countries | jq 'length'

# Get first 5 countries
curl -s http://localhost:8080/api/rfm/countries | jq '.[:5]'
```

---

## RFM Metrics Explained

### Recency (R)

Days since the customer's last purchase. **Lower is better.**

- Score 5: ≤ 30 days (very recent)
- Score 4: 31-60 days
- Score 3: 61-90 days
- Score 2: 91-180 days
- Score 1: > 180 days (inactive)

### Frequency (F)

Total number of transactions (distinct invoices). **Higher is better.**

- Score 5: ≥ 50 transactions
- Score 4: 20-49 transactions
- Score 3: 10-19 transactions
- Score 2: 5-9 transactions
- Score 1: < 5 transactions

### Monetary (M)

Total amount spent (sum of price × quantity). **Higher is better.**

- Score 5: ≥ $5,000
- Score 4: $2,000-$4,999
- Score 3: $1,000-$1,999
- Score 2: $500-$999
- Score 1: < $500

### RFM Score

Average of R, F, and M scores (1-5 scale).

### Customer Segments

Based on RFM scores, customers are automatically classified into:

| Segment             | Characteristics                                     |
| ------------------- | --------------------------------------------------- |
| **Champions**       | High RFM scores (R≥4, F≥4, M≥4) - Best customers    |
| **Loyal Customers** | High frequency and monetary (F≥4, M≥3)              |
| **Promising**       | Recent purchases with decent frequency (R≥3, F≥2)   |
| **New Customers**   | Recent but low frequency (R≥4, F≤2)                 |
| **Need Attention**  | Medium recency (R=2-3)                              |
| **At Risk**         | Low recency but historically good (R≤2, F≥3 or M≥3) |
| **Lost Customers**  | Very low recency and frequency (R=1, F≤2)           |
| **Inactive**        | All other combinations                              |

---

## Testing Examples

### 1. Pagination Examples

```bash
# Get first page with default size (20)
curl -s http://localhost:8080/api/rfm/customers | jq '.'

# Check total number of customers across all pages
curl -s http://localhost:8080/api/rfm/customers | jq '.totalElements'

# Get all pages programmatically
for page in {0..4}; do
  echo "Page $page:"
  curl -s "http://localhost:8080/api/rfm/customers?page=$page&size=10" | jq '.customers | length'
done

# Get large page for export
curl -s "http://localhost:8080/api/rfm/customers?size=100" | jq '.customers' > customers_page1.json
```

### 2. Get Overview Statistics

```bash
# Get total number of customers (from pagination metadata)
curl -s http://localhost:8080/api/rfm/customers | jq '.totalElements'

# Count customers by segment (first 100 customers)
curl -s "http://localhost:8080/api/rfm/customers?size=100" | \
  jq '[.customers | group_by(.customerSegment) | .[] | {segment: .[0].customerSegment, count: length}]'

# Get top 10 customers by monetary value from first page
curl -s "http://localhost:8080/api/rfm/customers?size=100" | \
  jq '.customers | sort_by(.monetary) | reverse | .[:10] | .[] | {customerId, monetary, segment: .customerSegment}'
```

### 5. Find At-Risk Customers

```bash
# Get "At Risk" customers from first page
curl -s "http://localhost:8080/api/rfm/customers?size=50" | \
  jq '.customers | map(select(.customerSegment == "At Risk"))'

# Count at-risk customers from a larger sample
curl -s "http://localhost:8080/api/rfm/customers?size=100" | \
  jq '[.customers | .[] | select(.customerSegment == "At Risk")] | length'
```

### 3. Country-Specific Analysis

```bash
# Get total UK customers (from pagination metadata)
curl -X POST http://localhost:8080/api/rfm/calculate \
  -H "Content-Type: application/json" \
  -d '{"country": "United Kingdom"}' | \
  jq '.totalElements'

# Get first 50 UK customers
curl -X POST "http://localhost:8080/api/rfm/calculate?size=50" \
  -H "Content-Type: application/json" \
  -d '{"country": "United Kingdom"}' | jq '.customers'

# Compare UK vs France customer counts
echo "UK Customers:"
curl -s -X POST http://localhost:8080/api/rfm/calculate \
  -H "Content-Type: application/json" \
  -d '{"country": "United Kingdom"}' | jq '.totalElements'

echo "France Customers:"
curl -s -X POST http://localhost:8080/api/rfm/calculate \
  -H "Content-Type: application/json" \
  -d '{"country": "France"}' | jq '.totalElements'
```

### 4. Time-Based Analysis

```bash
# Year 2009-2010 analysis
curl -X POST http://localhost:8080/api/rfm/calculate \
  -H "Content-Type: application/json" \
  -d '{
    "startYear": 2009,
    "startMonth": 12,
    "startDay": 1,
    "endYear": 2010,
    "endMonth": 3,
    "endDay": 31
  }' | jq '{totalElements, appliedFilters, currentPage, totalPages}'

# Compare H1 vs H2 2010
echo "H1 2010 Customers:"
curl -s -X POST http://localhost:8080/api/rfm/calculate \
  -H "Content-Type: application/json" \
  -d '{"startYear": 2010, "startMonth": 1, "startDay": 1, "endYear": 2010, "endMonth": 6, "endDay": 30}' | \
  jq '.totalElements'

echo "H2 2010 Customers:"
curl -s -X POST http://localhost:8080/api/rfm/calculate \
  -H "Content-Type: application/json" \
  -d '{"startYear": 2010, "startMonth": 7, "startDay": 1, "endYear": 2010, "endMonth": 12, "endDay": 31}' | \
  jq '.totalElements'
```

### 5. Error Handling Tests

```bash
# Test non-existent customer (should return 404)
curl -i http://localhost:8080/api/rfm/customer/999999999

# Test invalid request body (should return 400)
curl -i -X POST http://localhost:8080/api/rfm/calculate \
  -H "Content-Type: application/json" \
  -d 'invalid json'
```

---

## Running the Application

### Using Docker Compose (Recommended)

```bash
# Start all services
docker compose up --build -d

# View backend logs
docker compose logs -f backend

# Stop services
docker compose down
```

### Using Gradle (Local Development)

```bash
# Build the project
./gradlew clean build

# Run tests
./gradlew test

# Run the application
./gradlew bootRun

# Build without tests
./gradlew clean build -x test
```

### Environment Variables

The application requires these environment variables (automatically set in Docker Compose):

| Variable      | Description       | Default                      |
| ------------- | ----------------- | ---------------------------- |
| `DB_ADDRESS`  | Database JDBC URL | `jdbc:mysql://database:3306` |
| `DB_DATABASE` | Database name     | `template_db`                |
| `DB_USER`     | Database username | `root`                       |
| `DB_PASSWORD` | Database password | `pwd`                        |

---

## Health Check

Verify the application is running:

```bash
# Check if server is responding
curl -I http://localhost:8080/api/rfm/countries

# Should return HTTP 200 OK
```
