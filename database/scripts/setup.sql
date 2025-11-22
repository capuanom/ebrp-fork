DROP TABLE IF EXISTS raw_transactions;
DROP TABLE IF EXISTS clean_transactions;

CREATE TABLE raw_transactions(
    id INT AUTO_INCREMENT PRIMARY KEY,
    Invoice VARCHAR(255),
    StockCode VARCHAR(255),
    Description TEXT,
    Quantity INT,
    InvoiceDate VARCHAR(255),
    Price FLOAT,
    CustomerID INT,
    Country VARCHAR(255),
    INDEX idx_customer_id (CustomerID)
);

CREATE TABLE clean_transactions(
    id INT AUTO_INCREMENT PRIMARY KEY,
    Invoice VARCHAR(255),
    StockCode VARCHAR(255),
    Description TEXT,
    Quantity INT,
    Year INT,
    Month INT,
    Day INT,
    Time INT,
    Price FLOAT,
    CustomerID INT,
    Country VARCHAR(255),
    -- Optimized indexes for RFM queries
    INDEX idx_customer_id (CustomerID),
    INDEX idx_customer_country (CustomerID, Country),
    INDEX idx_customer_date (CustomerID, Year, Month, Day),
    INDEX idx_customer_country_date (CustomerID, Country, Year, Month, Day),
    INDEX idx_country (Country),
    INDEX idx_date (Year, Month, Day),
    INDEX idx_invoice (Invoice)
) ENGINE=InnoDB;
