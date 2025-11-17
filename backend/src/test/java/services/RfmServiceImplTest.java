package services;

import dao.TransactionRepository;
import dto.RfmFilterRequest;
import dto.RfmResponse;
import models.RfmMetrics;
import models.Transaction;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class RfmServiceImplTest {

    @Mock
    private TransactionRepository transactionRepository;

    @InjectMocks
    private RfmServiceImpl rfmService;

    private List<Transaction> sampleTransactions;

    @BeforeEach
    public void setUp() {
        // Create sample transactions for testing
        Transaction t1 = new Transaction("INV001", "STOCK1", "Product 1",
                5, 2023, 1, 15, 1030, 10.0, 12345L, "United Kingdom");
        Transaction t2 = new Transaction("INV002", "STOCK2", "Product 2",
                3, 2023, 2, 20, 1415, 20.0, 12345L, "United Kingdom");
        Transaction t3 = new Transaction("INV003", "STOCK3", "Product 3",
                2, 2023, 3, 10, 900, 15.0, 12345L, "United Kingdom");

        sampleTransactions = Arrays.asList(t1, t2, t3);
    }

    @Test
    public void testCalculateAllCustomersRfm() {
        // Arrange - Mock the new optimized query methods
        when(transactionRepository.countDistinctCustomers()).thenReturn(2L);
        when(transactionRepository.findMaxTransactionDate()).thenReturn(20230410); // 2023-04-10

        // Mock the aggregated result rows: customerId, country, maxDateInt,
        // transactionCount, totalAmount
        Object[] row1 = { 12345L, "United Kingdom", 20230310, 3, 140.0 };
        Object[] row2 = { 67890L, "United Kingdom", 20230310, 3, 140.0 };
        List<Object[]> results = Arrays.asList(row1, row2);

        when(transactionRepository.calculateRfmMetricsPaginated(20, 0)).thenReturn(results);

        // Act
        Pageable pageable = PageRequest.of(0, 20);
        RfmResponse response = rfmService.calculateAllCustomersRfm(pageable);

        // Assert
        assertNotNull(response);
        assertEquals(2, response.getTotalCustomers());
        assertEquals(2, response.getCustomers().size());
        verify(transactionRepository, times(1)).countDistinctCustomers();
        verify(transactionRepository, times(1)).calculateRfmMetricsPaginated(20, 0);
    }

    @Test
    public void testCalculateCustomerRfm() {
        // Arrange
        Long customerId = 12345L;
        when(transactionRepository.findByCustomerId(customerId)).thenReturn(sampleTransactions);
        when(transactionRepository.findMaxTransactionDate()).thenReturn(20230410); // 2023-04-10

        // Act
        RfmMetrics metrics = rfmService.calculateCustomerRfm(customerId);

        // Assert
        assertNotNull(metrics);
        assertEquals(customerId, metrics.getCustomerId());
        assertEquals("United Kingdom", metrics.getCountry());

        // Recency: days between 2023-03-10 (last transaction) and 2023-04-10
        // (reference) = 31 days
        assertEquals(31, metrics.getRecency());

        // Frequency: 3 distinct invoices
        assertEquals(3, metrics.getFrequency());

        // Monetary: (5*10) + (3*20) + (2*15) = 50 + 60 + 30 = 140
        assertEquals(140.0, metrics.getMonetary(), 0.01);

        assertNotNull(metrics.getRfmScore());
        assertNotNull(metrics.getCustomerSegment());
    }

    @Test
    public void testCalculateCustomerRfm_NoTransactions() {
        // Arrange
        Long customerId = 99999L;
        when(transactionRepository.findByCustomerId(customerId)).thenReturn(Arrays.asList());

        // Act
        RfmMetrics metrics = rfmService.calculateCustomerRfm(customerId);

        // Assert
        assertNull(metrics);
    }

    @Test
    public void testCalculateFilteredRfm_WithCountry() {
        // Arrange
        RfmFilterRequest filter = new RfmFilterRequest();
        filter.setCountry("United Kingdom");

        when(transactionRepository.countDistinctCustomersByCountry("United Kingdom")).thenReturn(1L);
        when(transactionRepository.findMaxTransactionDate()).thenReturn(20230410);

        // Mock the aggregated result
        Object[] row = new Object[] { 12345L, "United Kingdom", 20230310, 3, 140.0 };
        List<Object[]> results = new ArrayList<>();
        results.add(row);
        when(transactionRepository.calculateRfmMetricsByCountryPaginated("United Kingdom", 20, 0))
                .thenReturn(results);

        // Act
        Pageable pageable = PageRequest.of(0, 20);
        RfmResponse response = rfmService.calculateFilteredRfm(filter, pageable);

        // Assert
        assertNotNull(response);
        assertEquals(1, response.getTotalCustomers());
        assertTrue(response.getAppliedFilters().contains("United Kingdom"));
        verify(transactionRepository, times(1)).countDistinctCustomersByCountry("United Kingdom");
    }

    @Test
    public void testCalculateFilteredRfm_WithDateRange() {
        // Arrange
        RfmFilterRequest filter = new RfmFilterRequest();
        filter.setStartYear(2023);
        filter.setStartMonth(1);
        filter.setStartDay(1);
        filter.setEndYear(2023);
        filter.setEndMonth(12);
        filter.setEndDay(31);

        int startDate = 20230101;
        int endDate = 20231231;

        when(transactionRepository.countDistinctCustomersByDateRange(startDate, endDate)).thenReturn(1L);
        when(transactionRepository.findMaxTransactionDate()).thenReturn(20230410);

        // Mock the aggregated result
        Object[] row = new Object[] { 12345L, "United Kingdom", 20230310, 3, 140.0 };
        List<Object[]> results = new ArrayList<>();
        results.add(row);
        when(transactionRepository.calculateRfmMetricsByDateRangePaginated(startDate, endDate, 20, 0))
                .thenReturn(results);

        // Act
        Pageable pageable = PageRequest.of(0, 20);
        RfmResponse response = rfmService.calculateFilteredRfm(filter, pageable);

        // Assert
        assertNotNull(response);
        assertTrue(response.getAppliedFilters().contains("Date Range"));
        verify(transactionRepository, times(1)).countDistinctCustomersByDateRange(startDate, endDate);
    }

    @Test
    public void testGetAllCountries() {
        // Arrange
        List<String> countries = Arrays.asList("United Kingdom", "France", "Germany");
        when(transactionRepository.findAllCountries()).thenReturn(countries);

        // Act
        List<String> result = rfmService.getAllCountries();

        // Assert
        assertEquals(3, result.size());
        assertTrue(result.contains("United Kingdom"));
        verify(transactionRepository, times(1)).findAllCountries();
    }

    @Test
    public void testRfmMetrics_Calculation() {
        // Test the RFM metrics calculation logic
        RfmMetrics metrics = new RfmMetrics(12345L, "UK", 30, 50, 5000.0);

        // With these values:
        // Recency 30 days = score 5
        // Frequency 50 = score 5
        // Monetary 5000 = score 5
        // Average = 5
        assertEquals(5, metrics.getRfmScore());
        assertEquals("Champions", metrics.getCustomerSegment());
    }

    @Test
    public void testRfmMetrics_AtRiskCustomer() {
        // Low recency (200 days = score 1), but good frequency and monetary
        RfmMetrics metrics = new RfmMetrics(12345L, "UK", 200, 15, 1500.0);

        // With rScore=1, fScore=3, mScore=3, should match "At Risk" condition
        assertEquals("At Risk", metrics.getCustomerSegment());
    }

    @Test
    public void testRfmMetrics_NewCustomer() {
        // Recent (10 days = score 5), but low frequency and monetary
        RfmMetrics metrics = new RfmMetrics(12345L, "UK", 10, 2, 200.0);

        assertEquals("New Customers", metrics.getCustomerSegment());
    }
}
