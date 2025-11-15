package models;

/**
 * RFM (Recency, Frequency, Monetary) metrics for customer analysis
 */
public class RfmMetrics {

    private Long customerId;
    private String country;
    private Integer recency; // Days since last purchase
    private Integer frequency; // Total number of transactions
    private Double monetary; // Total amount spent
    private Integer rfmScore; // Combined RFM score (1-5 scale)
    private String customerSegment; // Segment label (e.g., "Champions", "At Risk")

    // Constructors
    public RfmMetrics() {
    }

    public RfmMetrics(Long customerId, String country, Integer recency,
            Integer frequency, Double monetary) {
        this.customerId = customerId;
        this.country = country;
        this.recency = recency;
        this.frequency = frequency;
        this.monetary = monetary;
        this.rfmScore = calculateRfmScore();
        this.customerSegment = determineSegment();
    }

    /**
     * Calculate RFM score (simplified 1-5 scale)
     * Lower recency is better, higher frequency and monetary are better
     */
    private Integer calculateRfmScore() {
        int rScore = getRecencyScore();
        int fScore = getFrequencyScore();
        int mScore = getMonetaryScore();

        // Average of the three scores
        return (rScore + fScore + mScore) / 3;
    }

    private int getRecencyScore() {
        if (recency == null)
            return 1;
        if (recency <= 30)
            return 5;
        if (recency <= 60)
            return 4;
        if (recency <= 90)
            return 3;
        if (recency <= 180)
            return 2;
        return 1;
    }

    private int getFrequencyScore() {
        if (frequency == null)
            return 1;
        if (frequency >= 50)
            return 5;
        if (frequency >= 20)
            return 4;
        if (frequency >= 10)
            return 3;
        if (frequency >= 5)
            return 2;
        return 1;
    }

    private int getMonetaryScore() {
        if (monetary == null)
            return 1;
        if (monetary >= 5000)
            return 5;
        if (monetary >= 2000)
            return 4;
        if (monetary >= 1000)
            return 3;
        if (monetary >= 500)
            return 2;
        return 1;
    }

    /**
     * Determine customer segment based on RFM scores
     */
    private String determineSegment() {
        int rScore = getRecencyScore();
        int fScore = getFrequencyScore();
        int mScore = getMonetaryScore();

        // Champions: High RFM
        if (rScore >= 4 && fScore >= 4 && mScore >= 4) {
            return "Champions";
        }
        // Loyal Customers: High frequency
        if (fScore >= 4 && mScore >= 3) {
            return "Loyal Customers";
        }
        // At Risk: Low recency but historically good
        if (rScore <= 2 && (fScore >= 3 || mScore >= 3)) {
            return "At Risk";
        }
        // Lost Customers: Very low recency
        if (rScore == 1 && fScore <= 2) {
            return "Lost Customers";
        }
        // New Customers: Recent but low frequency
        if (rScore >= 4 && fScore <= 2) {
            return "New Customers";
        }
        // Promising: Recent with decent frequency
        if (rScore >= 3 && fScore >= 2) {
            return "Promising";
        }
        // Need Attention: Medium scores
        if (rScore >= 2 && rScore <= 3) {
            return "Need Attention";
        }

        return "Inactive";
    }

    // Getters and Setters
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

    public Integer getRecency() {
        return recency;
    }

    public void setRecency(Integer recency) {
        this.recency = recency;
        this.rfmScore = calculateRfmScore();
        this.customerSegment = determineSegment();
    }

    public Integer getFrequency() {
        return frequency;
    }

    public void setFrequency(Integer frequency) {
        this.frequency = frequency;
        this.rfmScore = calculateRfmScore();
        this.customerSegment = determineSegment();
    }

    public Double getMonetary() {
        return monetary;
    }

    public void setMonetary(Double monetary) {
        this.monetary = monetary;
        this.rfmScore = calculateRfmScore();
        this.customerSegment = determineSegment();
    }

    public Integer getRfmScore() {
        return rfmScore;
    }

    public void setRfmScore(Integer rfmScore) {
        this.rfmScore = rfmScore;
    }

    public String getCustomerSegment() {
        return customerSegment;
    }

    public void setCustomerSegment(String customerSegment) {
        this.customerSegment = customerSegment;
    }
}
