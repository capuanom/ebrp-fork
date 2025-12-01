package dto;

public class MonthlyRevenue {
    private int year;
    private int month;
    private double totalRevenue;
    private long orderCount;
    private long uniqueCustomers;

    public MonthlyRevenue(int year,
            int month,
            double totalRevenue,
            long orderCount,
            long uniqueCustomers) {
        this.year = year;
        this.month = month;
        this.totalRevenue = totalRevenue;
        this.orderCount = orderCount;
        this.uniqueCustomers = uniqueCustomers;
    }

    public int getYear() {
        return year;
    }

    public int getMonth() {
        return month;
    }

    public double getTotalRevenue() {
        return totalRevenue;
    }

    public long getOrderCount() {
        return orderCount;
    }

    public long getUniqueCustomers() {
        return uniqueCustomers;
    }

    // If you’re using setters / no-arg ctor for Jackson, add:
    public MonthlyRevenue() {
    }

    public void setYear(int year) {
        this.year = year;
    }

    public void setMonth(int month) {
        this.month = month;
    }

    public void setTotalRevenue(double totalRevenue) {
        this.totalRevenue = totalRevenue;
    }

    public void setOrderCount(long orderCount) {
        this.orderCount = orderCount;
    }

    public void setUniqueCustomers(long uniqueCustomers) {
        this.uniqueCustomers = uniqueCustomers;
    }
}