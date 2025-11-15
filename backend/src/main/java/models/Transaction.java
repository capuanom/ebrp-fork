package models;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "clean_transactions")
public class Transaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Integer id;

    @Column(name = "Invoice")
    private String invoice;

    @Column(name = "StockCode")
    private String stockCode;

    @Column(name = "Description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "Quantity")
    private Integer quantity;

    @Column(name = "Year")
    private Integer year;

    @Column(name = "Month")
    private Integer month;

    @Column(name = "Day")
    private Integer day;

    @Column(name = "Time")
    private Integer time;

    @Column(name = "Price")
    private Double price;

    @Column(name = "CustomerID")
    private Long customerId;

    @Column(name = "Country")
    private String country;

    // Constructors
    public Transaction() {
    }

    public Transaction(String invoice, String stockCode, String description,
            Integer quantity, Integer year, Integer month, Integer day,
            Integer time, Double price, Long customerId, String country) {
        this.invoice = invoice;
        this.stockCode = stockCode;
        this.description = description;
        this.quantity = quantity;
        this.year = year;
        this.month = month;
        this.day = day;
        this.time = time;
        this.price = price;
        this.customerId = customerId;
        this.country = country;
    }

    // Helper method to get transaction date
    public LocalDateTime getTransactionDate() {
        try {
            int hour = time / 100;
            int minute = time % 100;
            return LocalDateTime.of(year, month, day, hour, minute);
        } catch (Exception e) {
            return LocalDateTime.of(year, month, day, 0, 0);
        }
    }

    // Helper method to calculate total amount
    public Double getTotalAmount() {
        if (price != null && quantity != null) {
            return price * quantity;
        }
        return 0.0;
    }

    // Getters and Setters
    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getInvoice() {
        return invoice;
    }

    public void setInvoice(String invoice) {
        this.invoice = invoice;
    }

    public String getStockCode() {
        return stockCode;
    }

    public void setStockCode(String stockCode) {
        this.stockCode = stockCode;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public Integer getYear() {
        return year;
    }

    public void setYear(Integer year) {
        this.year = year;
    }

    public Integer getMonth() {
        return month;
    }

    public void setMonth(Integer month) {
        this.month = month;
    }

    public Integer getDay() {
        return day;
    }

    public void setDay(Integer day) {
        this.day = day;
    }

    public Integer getTime() {
        return time;
    }

    public void setTime(Integer time) {
        this.time = time;
    }

    public Double getPrice() {
        return price;
    }

    public void setPrice(Double price) {
        this.price = price;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Long customerId) {
        this.customerId = customerId;
    }

    public String getCountry() {
        return country;
    }

    public void setCountry(String country) {
        this.country = country;
    }
}
