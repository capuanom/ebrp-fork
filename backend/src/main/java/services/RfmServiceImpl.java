package services;

import dao.TransactionRepository;
import dto.RfmFilterRequest;
import dto.RfmResponse;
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
        List<Long> allCustomerIds = transactionRepository.findAllCustomerIds();

        // Calculate total elements and pages
        long totalElements = allCustomerIds.size();
        int totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

        // Get paginated customer IDs
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), allCustomerIds.size());
        List<Long> paginatedCustomerIds = allCustomerIds.subList(start, end);

        // Calculate RFM for paginated customers
        List<RfmMetrics> rfmMetrics = new ArrayList<>();
        for (Long customerId : paginatedCustomerIds) {
            RfmMetrics metrics = calculateCustomerRfm(customerId);
            if (metrics != null) {
                rfmMetrics.add(metrics);
            }
        }

        return new RfmResponse(rfmMetrics, rfmMetrics.size(), "None",
                pageable.getPageNumber(), pageable.getPageSize(), totalPages, totalElements);
    }

    @Override
    public RfmResponse calculateFilteredRfm(RfmFilterRequest filterRequest, Pageable pageable) {
        List<Long> allCustomerIds;

        // Filter by country if specified
        if (filterRequest.getCountry() != null && !filterRequest.getCountry().isEmpty()) {
            allCustomerIds = transactionRepository.findCustomerIdsByCountry(filterRequest.getCountry());
        } else {
            allCustomerIds = transactionRepository.findAllCustomerIds();
        }

        // Calculate total elements and pages
        long totalElements = allCustomerIds.size();
        int totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

        // Get paginated customer IDs
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), allCustomerIds.size());
        List<Long> paginatedCustomerIds = allCustomerIds.subList(start, end);

        // Calculate RFM for paginated customers
        List<RfmMetrics> rfmMetrics = new ArrayList<>();
        for (Long customerId : paginatedCustomerIds) {
            RfmMetrics metrics = calculateCustomerRfm(customerId, filterRequest);
            if (metrics != null) {
                rfmMetrics.add(metrics);
            }
        }

        String filterDescription = buildFilterDescription(filterRequest);
        return new RfmResponse(rfmMetrics, rfmMetrics.size(), filterDescription,
                pageable.getPageNumber(), pageable.getPageSize(), totalPages, totalElements);
    }

    @Override
    public RfmMetrics calculateCustomerRfm(Long customerId) {
        return calculateCustomerRfm(customerId, null);
    }

    @Override
    public RfmMetrics calculateCustomerRfm(Long customerId, RfmFilterRequest filterRequest) {
        List<Transaction> transactions;

        // Get transactions based on filters
        if (filterRequest != null) {
            transactions = getFilteredTransactions(customerId, filterRequest);
        } else {
            transactions = transactionRepository.findByCustomerId(customerId);
        }

        if (transactions.isEmpty()) {
            return null;
        }

        // Calculate RFM metrics
        Integer recency = calculateRecency(transactions);
        Integer frequency = calculateFrequency(transactions);
        Double monetary = calculateMonetary(transactions);

        // Get customer's country (from first transaction)
        String country = transactions.get(0).getCountry();

        return new RfmMetrics(customerId, country, recency, frequency, monetary);
    }

    @Override
    public List<String> getAllCountries() {
        return transactionRepository.findAllCountries();
    }

    /**
     * Get filtered transactions based on filter request
     */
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

    /**
     * Calculate recency: days since last purchase
     */
    private Integer calculateRecency(List<Transaction> transactions) {
        if (transactions.isEmpty()) {
            return null;
        }

        // Find the most recent transaction date
        LocalDate mostRecentDate = transactions.stream()
                .map(t -> LocalDate.of(t.getYear(), t.getMonth(), t.getDay()))
                .max(LocalDate::compareTo)
                .orElse(null);

        if (mostRecentDate == null) {
            return null;
        }

        // Get the reference date (most recent date in entire dataset)
        Integer maxDateInt = transactionRepository.findMaxTransactionDate();
        if (maxDateInt == null) {
            return null;
        }

        int year = maxDateInt / 10000;
        int month = (maxDateInt % 10000) / 100;
        int day = maxDateInt % 100;
        LocalDate referenceDate = LocalDate.of(year, month, day);

        // Calculate days between most recent purchase and reference date
        long daysBetween = ChronoUnit.DAYS.between(mostRecentDate, referenceDate);
        return (int) daysBetween;
    }

    /**
     * Calculate frequency: total number of transactions
     */
    private Integer calculateFrequency(List<Transaction> transactions) {
        // Count distinct invoices (one invoice = one transaction)
        return (int) transactions.stream()
                .map(Transaction::getInvoice)
                .distinct()
                .count();
    }

    /**
     * Calculate monetary: total amount spent
     */
    private Double calculateMonetary(List<Transaction> transactions) {
        return transactions.stream()
                .mapToDouble(Transaction::getTotalAmount)
                .sum();
    }

    /**
     * Build a human-readable description of applied filters
     */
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
}
