package services;

import dao.TransactionRepository;
import dto.RfmFilterRequest;
import dto.RfmResponse;
import dto.MonthlyRevenue;
import models.RfmMetrics;
import models.Transaction;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
public class RfmServiceImpl implements RfmService {

    @Autowired
    private TransactionRepository transactionRepository;

    @Override
    public RfmResponse calculateAllCustomersRfm(Pageable pageable) {
        // Get total count efficiently
        long totalElements = transactionRepository.countDistinctCustomers();
        int totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

        // Get RFM metrics directly from database with aggregation
        List<Object[]> results = transactionRepository.calculateRfmMetricsPaginated(
                pageable.getPageSize(),
                (int) pageable.getOffset());

        // Get reference date once for recency calculation
        Integer maxDateInt = transactionRepository.findMaxTransactionDate();
        LocalDate referenceDate = parseDate(maxDateInt);

        // Convert results to RfmMetrics
        List<RfmMetrics> rfmMetrics = new ArrayList<>();
        for (Object[] row : results) {
            RfmMetrics metrics = convertToRfmMetrics(row, referenceDate);
            if (metrics != null) {
                rfmMetrics.add(metrics);
            }
        }

        return new RfmResponse(
                rfmMetrics,
                rfmMetrics.size(),
                "None",
                pageable.getPageNumber(),
                pageable.getPageSize(),
                totalPages,
                totalElements);
    }

    @Override
    public RfmResponse calculateFilteredRfm(RfmFilterRequest filterRequest, Pageable pageable) {
        boolean hasDateFilter = filterRequest.getStartYear() != null && filterRequest.getEndYear() != null;
        boolean hasCountryFilter = filterRequest.getCountry() != null && !filterRequest.getCountry().isEmpty();

        long totalElements;
        List<Object[]> results;

        // Get reference date once for recency calculation
        Integer maxDateInt = transactionRepository.findMaxTransactionDate();
        LocalDate referenceDate = parseDate(maxDateInt);

        if (hasDateFilter && hasCountryFilter) {
            int startDate = calculateDateInt(
                    filterRequest.getStartYear(),
                    filterRequest.getStartMonth() != null ? filterRequest.getStartMonth() : 1,
                    filterRequest.getStartDay() != null ? filterRequest.getStartDay() : 1);
            int endDate = calculateDateInt(
                    filterRequest.getEndYear(),
                    filterRequest.getEndMonth() != null ? filterRequest.getEndMonth() : 12,
                    filterRequest.getEndDay() != null ? filterRequest.getEndDay() : 31);
            totalElements = transactionRepository.countDistinctCustomersByCountryAndDateRange(
                    filterRequest.getCountry(), startDate, endDate);
            results = transactionRepository.calculateRfmMetricsByCountryAndDateRangePaginated(
                    filterRequest.getCountry(), startDate, endDate,
                    pageable.getPageSize(), (int) pageable.getOffset());
        } else if (hasDateFilter) {
            int startDate = calculateDateInt(
                    filterRequest.getStartYear(),
                    filterRequest.getStartMonth() != null ? filterRequest.getStartMonth() : 1,
                    filterRequest.getStartDay() != null ? filterRequest.getStartDay() : 1);
            int endDate = calculateDateInt(
                    filterRequest.getEndYear(),
                    filterRequest.getEndMonth() != null ? filterRequest.getEndMonth() : 12,
                    filterRequest.getEndDay() != null ? filterRequest.getEndDay() : 31);
            totalElements = transactionRepository.countDistinctCustomersByDateRange(startDate, endDate);
            results = transactionRepository.calculateRfmMetricsByDateRangePaginated(
                    startDate, endDate,
                    pageable.getPageSize(), (int) pageable.getOffset());
        } else if (hasCountryFilter) {
            totalElements = transactionRepository.countDistinctCustomersByCountry(filterRequest.getCountry());
            results = transactionRepository.calculateRfmMetricsByCountryPaginated(
                    filterRequest.getCountry(),
                    pageable.getPageSize(), (int) pageable.getOffset());
        } else {
            totalElements = transactionRepository.countDistinctCustomers();
            results = transactionRepository.calculateRfmMetricsPaginated(
                    pageable.getPageSize(), (int) pageable.getOffset());
        }

        int totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

        List<RfmMetrics> rfmMetrics = new ArrayList<>();
        for (Object[] row : results) {
            RfmMetrics metrics = convertToRfmMetrics(row, referenceDate);
            if (metrics != null) {
                rfmMetrics.add(metrics);
            }
        }

        String filterDescription = buildFilterDescription(filterRequest);
        return new RfmResponse(
                rfmMetrics,
                rfmMetrics.size(),
                filterDescription,
                pageable.getPageNumber(),
                pageable.getPageSize(),
                totalPages,
                totalElements);
    }

    @Override
    public RfmMetrics calculateCustomerRfm(Long customerId) {
        return calculateCustomerRfm(customerId, null);
    }

    @Override
    public RfmMetrics calculateCustomerRfm(Long customerId, RfmFilterRequest filterRequest) {
        List<Transaction> transactions;

        if (filterRequest != null) {
            transactions = getFilteredTransactions(customerId, filterRequest);
        } else {
            transactions = transactionRepository.findByCustomerId(customerId);
        }

        if (transactions.isEmpty()) {
            return null;
        }

        Integer recency = calculateRecency(transactions);
        Integer frequency = calculateFrequency(transactions);
        Double monetary = calculateMonetary(transactions);

        String country = transactions.get(0).getCountry();

        return new RfmMetrics(customerId, country, recency, frequency, monetary);
    }

    @Override
    public List<String> getAllCountries() {
        return transactionRepository.findAllCountries();
    }

    // ========= helper methods for customer-level RFM =========

    private List<Transaction> getFilteredTransactions(Long customerId, RfmFilterRequest filterRequest) {
        boolean hasDateFilter = filterRequest.getStartYear() != null &&
                filterRequest.getEndYear() != null;
        boolean hasCountryFilter = filterRequest.getCountry() != null &&
                !filterRequest.getCountry().isEmpty();

        if (hasDateFilter && hasCountryFilter) {
            return transactionRepository.findCustomerTransactionsInCountryAndDateRange(
                    customerId,
                    filterRequest.getCountry(),
                    filterRequest.getStartYear(),
                    filterRequest.getStartMonth() != null ? filterRequest.getStartMonth() : 1,
                    filterRequest.getStartDay() != null ? filterRequest.getStartDay() : 1,
                    filterRequest.getEndYear(),
                    filterRequest.getEndMonth() != null ? filterRequest.getEndMonth() : 12,
                    filterRequest.getEndDay() != null ? filterRequest.getEndDay() : 31);
        } else if (hasDateFilter) {
            return transactionRepository.findCustomerTransactionsInDateRange(
                    customerId,
                    filterRequest.getStartYear(),
                    filterRequest.getStartMonth() != null ? filterRequest.getStartMonth() : 1,
                    filterRequest.getStartDay() != null ? filterRequest.getStartDay() : 1,
                    filterRequest.getEndYear(),
                    filterRequest.getEndMonth() != null ? filterRequest.getEndMonth() : 12,
                    filterRequest.getEndDay() != null ? filterRequest.getEndDay() : 31);
        } else if (hasCountryFilter) {
            return transactionRepository.findByCustomerIdAndCountry(customerId, filterRequest.getCountry());
        } else {
            return transactionRepository.findByCustomerId(customerId);
        }
    }

    private Integer calculateRecency(List<Transaction> transactions) {
        if (transactions.isEmpty()) {
            return null;
        }

        LocalDate mostRecentDate = transactions.stream()
                .map(t -> LocalDate.of(t.getYear(), t.getMonth(), t.getDay()))
                .max(LocalDate::compareTo)
                .orElse(null);

        if (mostRecentDate == null) {
            return null;
        }

        Integer maxDateInt = transactionRepository.findMaxTransactionDate();
        if (maxDateInt == null) {
            return null;
        }

        int year = maxDateInt / 10000;
        int month = (maxDateInt % 10000) / 100;
        int day = maxDateInt % 100;
        LocalDate referenceDate = LocalDate.of(year, month, day);

        long daysBetween = ChronoUnit.DAYS.between(mostRecentDate, referenceDate);
        return (int) daysBetween;
    }

    private Integer calculateFrequency(List<Transaction> transactions) {
        return (int) transactions.stream()
                .map(Transaction::getInvoice)
                .distinct()
                .count();
    }

    private Double calculateMonetary(List<Transaction> transactions) {
        return transactions.stream()
                .mapToDouble(Transaction::getTotalAmount)
                .sum();
    }

    private String buildFilterDescription(RfmFilterRequest filterRequest) {
        if (filterRequest == null) {
            return "None";
        }

        List<String> filters = new ArrayList<>();

        if (filterRequest.getCountry() != null && !filterRequest.getCountry().isEmpty()) {
            filters.add("Country: " + filterRequest.getCountry());
        }

        if (filterRequest.getStartYear() != null && filterRequest.getEndYear() != null) {
            String startDate = String.format("%d-%02d-%02d",
                    filterRequest.getStartYear(),
                    filterRequest.getStartMonth() != null ? filterRequest.getStartMonth() : 1,
                    filterRequest.getStartDay() != null ? filterRequest.getStartDay() : 1);
            String endDate = String.format("%d-%02d-%02d",
                    filterRequest.getEndYear(),
                    filterRequest.getEndMonth() != null ? filterRequest.getEndMonth() : 12,
                    filterRequest.getEndDay() != null ? filterRequest.getEndDay() : 31);
            filters.add("Date Range: " + startDate + " to " + endDate);
        }

        return filters.isEmpty() ? "None" : String.join(", ", filters);
    }

    private RfmMetrics convertToRfmMetrics(Object[] row, LocalDate referenceDate) {
        if (row == null || row.length < 5) {
            return null;
        }

        try {
            Long customerId = ((Number) row[0]).longValue();
            String country = (String) row[1];
            Integer maxDateInt = ((Number) row[2]).intValue();
            Integer frequency = ((Number) row[3]).intValue();
            Double monetary = ((Number) row[4]).doubleValue();

            LocalDate lastPurchaseDate = parseDate(maxDateInt);
            Integer recency = (int) ChronoUnit.DAYS.between(lastPurchaseDate, referenceDate);

            return new RfmMetrics(customerId, country, recency, frequency, monetary);
        } catch (Exception e) {
            System.err.println("Error converting row to RfmMetrics: " + e.getMessage());
            return null;
        }
    }

    private LocalDate parseDate(Integer dateInt) {
        if (dateInt == null) {
            return LocalDate.now();
        }
        int year = dateInt / 10000;
        int month = (dateInt % 10000) / 100;
        int day = dateInt % 100;
        return LocalDate.of(year, month, day);
    }

    private int calculateDateInt(Integer year, Integer month, Integer day) {
        return year * 10000 + month * 100 + day;
    }

    @Override
    public List<MonthlyRevenue> getMonthlyRevenue() {
        List<Object[]> rows = transactionRepository.calculateMonthlyRevenue();
        return convertToMonthlyRevenue(rows);
    }

    @Override
    public List<MonthlyRevenue> getMonthlyRevenueByCountry(String country) {
        List<Object[]> rows = transactionRepository.calculateMonthlyRevenueByCountry(country);
        return convertToMonthlyRevenue(rows);
    }

    /**
     * Convert raw monthly revenue rows to DTOs.
     * Row format: year, month, totalRevenue, orderCount, uniqueCustomers
     */
    /**
     * Convert raw monthly revenue rows to DTOs.
     * Row format: year, month, totalRevenue, orderCount, uniqueCustomers
     */
    private List<MonthlyRevenue> convertToMonthlyRevenue(List<Object[]> rows) {
        List<MonthlyRevenue> result = new ArrayList<>();
        if (rows == null) {
            return result;
        }

        for (Object[] row : rows) {
            try {
                int year = ((Number) row[0]).intValue();
                int month = ((Number) row[1]).intValue();
                double totalRevenue = row[2] != null ? ((Number) row[2]).doubleValue() : 0.0;
                long orderCount = row[3] != null ? ((Number) row[3]).longValue() : 0L;
                long uniqueCustomers = row[4] != null ? ((Number) row[4]).longValue() : 0L;

                result.add(new MonthlyRevenue(
                        year,
                        month,
                        totalRevenue,
                        orderCount,
                        uniqueCustomers));
            } catch (Exception e) {
                System.err.println("Error converting row to MonthlyRevenue: " + e.getMessage());
            }
        }
        return result;
    }
}