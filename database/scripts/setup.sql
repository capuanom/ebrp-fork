CREATE TABLE IF NOT EXISTS raw_transactions(
    Invoice VARCHAR(255),
    StockCode VARCHAR(255),
    Description TEXT,
    Quantity INT,
    InvoiceDate VARCHAR(255),
    Price FLOAT,
    CustomerID INT,
    Country TEXT
);

CREATE TABLE IF NOT EXISTS clean_transactions(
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
    Country TEXT
);
