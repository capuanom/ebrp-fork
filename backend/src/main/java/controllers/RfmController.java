package controllers;

import dto.RfmFilterRequest;
import dto.RfmResponse;
import dto.MonthlyRevenue;
import models.RfmMetrics;
import services.RfmService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

/**
 * REST Controller for RFM Analysis endpoints
 */
@RestController
@RequestMapping("/api/rfm")
@CrossOrigin(origins = "*") // Allow frontend access
public class RfmController {

    private static final Logger logger = LoggerFactory.getLogger(RfmController.class);

    @Autowired
    private RfmService rfmService;

    /**
     * GET /api/rfm/customers
     * Get RFM metrics for all customers with pagination
     * 
     * @param page Page number (0-indexed, default: 0)
     * @param size Page size (default: 20)
     * @return Response with paginated list of customer RFM metrics
     */
    @GetMapping("/customers")
    public ResponseEntity<RfmResponse> getAllCustomersRfm(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        try {
            Pageable pageable = PageRequest.of(page, size);
            RfmResponse response = rfmService.calculateAllCustomersRfm(pageable);
            return ResponseEntity.ok(response);
        } catch (Exception e) { // Keeping generic Exception
            logger.error("Error calculating all customers RFM", e); // Added logging
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // Constants for default values

    /**
     * POST /api/rfm/calculate
     * Calculate RFM metrics with filters (country, date range) and pagination
     * 
     * @param filterRequest Filter criteria
     * @param page          Page number (0-indexed, default: 0)
     * @param size          Page size (default: 20)
     * @return Response with paginated filtered customer RFM metrics
     */
    @PostMapping("/calculate")
    public ResponseEntity<RfmResponse> calculateFilteredRfm(
            @RequestBody RfmFilterRequest filterRequest,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        try {
            Pageable pageable = PageRequest.of(page, size);
            RfmResponse response = rfmService.calculateFilteredRfm(filterRequest, pageable);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * GET /api/rfm/customer/{customerId}
     * Get RFM metrics for a specific customer
     * 
     * @param customerId Customer ID
     * @return RFM metrics for the specified customer
     */
    @GetMapping("/customer/{customerId}")
    public ResponseEntity<RfmMetrics> getCustomerRfm(@PathVariable Long customerId) {
        try {
            RfmMetrics metrics = rfmService.calculateCustomerRfm(customerId);
            if (metrics == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(metrics);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * POST /api/rfm/customer/{customerId}
     * Get RFM metrics for a specific customer with filters
     * 
     * @param customerId    Customer ID
     * @param filterRequest Filter criteria (country, date range)
     * @return RFM metrics for the specified customer with filters applied
     */
    @PostMapping("/customer/{customerId}")
    public ResponseEntity<RfmMetrics> getCustomerRfmFiltered(
            @PathVariable Long customerId,
            @RequestBody RfmFilterRequest filterRequest) {
        try {
            RfmMetrics metrics = rfmService.calculateCustomerRfm(customerId, filterRequest);
            if (metrics == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(metrics);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * GET /api/rfm/countries
     * Get list of all available countries for filtering
     * 
     * @return List of country names
     */
    @GetMapping("/countries")
    public ResponseEntity<List<String>> getAllCountries() {
        try {
            List<String> countries = rfmService.getAllCountries();
            return ResponseEntity.ok(countries);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * GET /api/rfm/monthly-revenue
     * Get total revenue per month, optionally filtered by country
     *
     * @param country Optional country filter
     * @return List of monthly revenue records
     */
    @GetMapping("/monthly-revenue")
    public ResponseEntity<List<MonthlyRevenue>> getMonthlyRevenue(
            @RequestParam(required = false) String country) {
        try {
            List<MonthlyRevenue> result;
            if (country != null && !country.isEmpty() && !"All Countries".equalsIgnoreCase(country)) {
                result = rfmService.getMonthlyRevenueByCountry(country);
            } else {
                result = rfmService.getMonthlyRevenue();
            }
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
}
