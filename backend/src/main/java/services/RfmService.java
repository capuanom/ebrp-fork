package services;

import dto.MonthlyRevenue;
import dto.RfmFilterRequest;
import dto.RfmResponse;
import models.RfmMetrics;
import org.springframework.data.domain.Pageable;

import java.util.List;

/**
 * Service interface for RFM (Recency, Frequency, Monetary) analysis
 */
public interface RfmService {

    /**
     * Calculate RFM metrics for all customers with pagination
     * 
     * @param pageable Pagination parameters
     * @return Response containing paginated list of all customer RFM metrics
     */
    RfmResponse calculateAllCustomersRfm(Pageable pageable);

    /**
     * Calculate RFM metrics for all customers with filters and pagination
     * 
     * @param filterRequest Filter criteria (country, date range)
     * @param pageable      Pagination parameters
     * @return Response containing paginated filtered list of customer RFM metrics
     */
    RfmResponse calculateFilteredRfm(RfmFilterRequest filterRequest, Pageable pageable);

    /**
     * Calculate RFM metrics for a specific customer
     * 
     * @param customerId Customer ID
     * @return RFM metrics for the specified customer
     */
    RfmMetrics calculateCustomerRfm(Long customerId);

    /**
     * Calculate RFM metrics for a specific customer with filters
     * 
     * @param customerId    Customer ID
     * @param filterRequest Filter criteria (country, date range)
     * @return RFM metrics for the specified customer with filters applied
     */
    RfmMetrics calculateCustomerRfm(Long customerId, RfmFilterRequest filterRequest);

    /**
     * Get all available countries for filtering
     * 
     * @return List of country names
     */
    List<String> getAllCountries();

    /**
     * Get total revenue per month (all countries)
     */
    List<MonthlyRevenue> getMonthlyRevenue();

    /**
     * Get total revenue per month filtered by country
     */
    List<MonthlyRevenue> getMonthlyRevenueByCountry(String country);
}
