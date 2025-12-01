package dao;

import models.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

        /**
         * Find all transactions for a specific customer
         */
        List<Transaction> findByCustomerId(Long customerId);

        /**
         * Find all transactions for a specific customer and country
         */
        List<Transaction> findByCustomerIdAndCountry(Long customerId, String country);

        /**
         * Get all distinct customer IDs
         */
        @Query("SELECT DISTINCT t.customerId FROM Transaction t WHERE t.customerId IS NOT NULL")
        List<Long> findAllCustomerIds();

        /**
         * Get all distinct customer IDs for a specific country
         */
        @Query("SELECT DISTINCT t.customerId FROM Transaction t WHERE t.customerId IS NOT NULL AND t.country = :country")
        List<Long> findCustomerIdsByCountry(@Param("country") String country);

        /**
         * Find transactions within a date range
         */
        @Query("SELECT t FROM Transaction t WHERE " +
                        "t.customerId IS NOT NULL AND " +
                        "(t.year > :startYear OR (t.year = :startYear AND t.month > :startMonth) OR " +
                        "(t.year = :startYear AND t.month = :startMonth AND t.day >= :startDay)) AND " +
                        "(t.year < :endYear OR (t.year = :endYear AND t.month < :endMonth) OR " +
                        "(t.year = :endYear AND t.month = :endMonth AND t.day <= :endDay))")
        List<Transaction> findTransactionsInDateRange(
                        @Param("startYear") Integer startYear,
                        @Param("startMonth") Integer startMonth,
                        @Param("startDay") Integer startDay,
                        @Param("endYear") Integer endYear,
                        @Param("endMonth") Integer endMonth,
                        @Param("endDay") Integer endDay);

        /**
         * Find transactions for a customer within a date range
         */
        @Query("SELECT t FROM Transaction t WHERE " +
                        "t.customerId = :customerId AND " +
                        "(t.year > :startYear OR (t.year = :startYear AND t.month > :startMonth) OR " +
                        "(t.year = :startYear AND t.month = :startMonth AND t.day >= :startDay)) AND " +
                        "(t.year < :endYear OR (t.year = :endYear AND t.month < :endMonth) OR " +
                        "(t.year = :endYear AND t.month = :endMonth AND t.day <= :endDay))")
        List<Transaction> findCustomerTransactionsInDateRange(
                        @Param("customerId") Long customerId,
                        @Param("startYear") Integer startYear,
                        @Param("startMonth") Integer startMonth,
                        @Param("startDay") Integer startDay,
                        @Param("endYear") Integer endYear,
                        @Param("endMonth") Integer endMonth,
                        @Param("endDay") Integer endDay);

        /**
         * Find transactions for a customer in a specific country within a date range
         */
        @Query("SELECT t FROM Transaction t WHERE " +
                        "t.customerId = :customerId AND t.country = :country AND " +
                        "(t.year > :startYear OR (t.year = :startYear AND t.month > :startMonth) OR " +
                        "(t.year = :startYear AND t.month = :startMonth AND t.day >= :startDay)) AND " +
                        "(t.year < :endYear OR (t.year = :endYear AND t.month < :endMonth) OR " +
                        "(t.year = :endYear AND t.month = :endMonth AND t.day <= :endDay))")
        List<Transaction> findCustomerTransactionsInCountryAndDateRange(
                        @Param("customerId") Long customerId,
                        @Param("country") String country,
                        @Param("startYear") Integer startYear,
                        @Param("startMonth") Integer startMonth,
                        @Param("startDay") Integer startDay,
                        @Param("endYear") Integer endYear,
                        @Param("endMonth") Integer endMonth,
                        @Param("endDay") Integer endDay);

        /**
         * Get the most recent transaction date (as separate year, month, day)
         */
        @Query("SELECT MAX(t.year * 10000 + t.month * 100 + t.day) FROM Transaction t")
        Integer findMaxTransactionDate();

        /**
         * Get all distinct countries
         */
        @Query("SELECT DISTINCT t.country FROM Transaction t WHERE t.country IS NOT NULL ORDER BY t.country")
        List<String> findAllCountries();

        /**
         * Calculate RFM metrics for all customers with pagination - OPTIMIZED
         * Returns: customerId, country, max_date_int, transaction_count, total_amount
         */
        @Query(value = "SELECT " +
                        "t.CustomerID as customerId, " +
                        "t.Country as country, " +
                        "MAX(t.Year * 10000 + t.Month * 100 + t.Day) as maxDateInt, " +
                        "COUNT(DISTINCT t.Invoice) as transactionCount, " +
                        "SUM(t.Quantity * t.Price) as totalAmount " +
                        "FROM clean_transactions t " +
                        "WHERE t.CustomerID IS NOT NULL " +
                        "GROUP BY t.CustomerID, t.Country " +
                        "ORDER BY t.CustomerID " +
                        "LIMIT :limit OFFSET :offset", nativeQuery = true)
        List<Object[]> calculateRfmMetricsPaginated(@Param("limit") int limit, @Param("offset") int offset);

        /**
         * Calculate RFM metrics filtered by country with pagination - OPTIMIZED
         */
        @Query(value = "SELECT " +
                        "t.CustomerID as customerId, " +
                        "t.Country as country, " +
                        "MAX(t.Year * 10000 + t.Month * 100 + t.Day) as maxDateInt, " +
                        "COUNT(DISTINCT t.Invoice) as transactionCount, " +
                        "SUM(t.Quantity * t.Price) as totalAmount " +
                        "FROM clean_transactions t " +
                        "WHERE t.CustomerID IS NOT NULL AND t.Country = :country " +
                        "GROUP BY t.CustomerID, t.Country " +
                        "ORDER BY t.CustomerID " +
                        "LIMIT :limit OFFSET :offset", nativeQuery = true)
        List<Object[]> calculateRfmMetricsByCountryPaginated(
                        @Param("country") String country,
                        @Param("limit") int limit,
                        @Param("offset") int offset);

        /**
         * Calculate RFM metrics filtered by date range with pagination - OPTIMIZED
         */
        @Query(value = "SELECT " +
                        "t.CustomerID as customerId, " +
                        "t.Country as country, " +
                        "MAX(t.Year * 10000 + t.Month * 100 + t.Day) as maxDateInt, " +
                        "COUNT(DISTINCT t.Invoice) as transactionCount, " +
                        "SUM(t.Quantity * t.Price) as totalAmount " +
                        "FROM clean_transactions t " +
                        "WHERE t.CustomerID IS NOT NULL " +
                        "AND (t.Year * 10000 + t.Month * 100 + t.Day) BETWEEN :startDate AND :endDate " +
                        "GROUP BY t.CustomerID, t.Country " +
                        "ORDER BY t.CustomerID " +
                        "LIMIT :limit OFFSET :offset", nativeQuery = true)
        List<Object[]> calculateRfmMetricsByDateRangePaginated(
                        @Param("startDate") int startDate,
                        @Param("endDate") int endDate,
                        @Param("limit") int limit,
                        @Param("offset") int offset);

        /**
         * Calculate RFM metrics filtered by country and date range with pagination -
         * OPTIMIZED
         */
        @Query(value = "SELECT " +
                        "t.CustomerID as customerId, " +
                        "t.Country as country, " +
                        "MAX(t.Year * 10000 + t.Month * 100 + t.Day) as maxDateInt, " +
                        "COUNT(DISTINCT t.Invoice) as transactionCount, " +
                        "SUM(t.Quantity * t.Price) as totalAmount " +
                        "FROM clean_transactions t " +
                        "WHERE t.CustomerID IS NOT NULL " +
                        "AND t.Country = :country " +
                        "AND (t.Year * 10000 + t.Month * 100 + t.Day) BETWEEN :startDate AND :endDate " +
                        "GROUP BY t.CustomerID, t.Country " +
                        "ORDER BY t.CustomerID " +
                        "LIMIT :limit OFFSET :offset", nativeQuery = true)
        List<Object[]> calculateRfmMetricsByCountryAndDateRangePaginated(
                        @Param("country") String country,
                        @Param("startDate") int startDate,
                        @Param("endDate") int endDate,
                        @Param("limit") int limit,
                        @Param("offset") int offset);

        /**
         * Count distinct customers - OPTIMIZED
         */
        @Query(value = "SELECT COUNT(DISTINCT CustomerID) FROM clean_transactions WHERE CustomerID IS NOT NULL", nativeQuery = true)
        long countDistinctCustomers();

        /**
         * Count distinct customers by country - OPTIMIZED
         */
        @Query(value = "SELECT COUNT(DISTINCT CustomerID) FROM clean_transactions WHERE CustomerID IS NOT NULL AND Country = :country", nativeQuery = true)
        long countDistinctCustomersByCountry(@Param("country") String country);

        /**
         * Count distinct customers by date range - OPTIMIZED
         */
        @Query(value = "SELECT COUNT(DISTINCT CustomerID) FROM clean_transactions " +
                        "WHERE CustomerID IS NOT NULL " +
                        "AND (Year * 10000 + Month * 100 + Day) BETWEEN :startDate AND :endDate", nativeQuery = true)
        long countDistinctCustomersByDateRange(
                        @Param("startDate") int startDate,
                        @Param("endDate") int endDate);

        /**
         * Count distinct customers by country and date range - OPTIMIZED
         */
        @Query(value = "SELECT COUNT(DISTINCT CustomerID) FROM clean_transactions " +
                        "WHERE CustomerID IS NOT NULL " +
                        "AND Country = :country " +
                        "AND (Year * 10000 + Month * 100 + Day) BETWEEN :startDate AND :endDate", nativeQuery = true)
        long countDistinctCustomersByCountryAndDateRange(
                        @Param("country") String country,
                        @Param("startDate") int startDate,
                        @Param("endDate") int endDate);

        /**
         * Total revenue per month (all countries),
         * plus number of orders and unique customers.
         */
        @Query(value = "SELECT " +
                        "Year AS year, " +
                        "Month AS month, " +
                        "SUM(Quantity * Price) AS totalRevenue, " +
                        "COUNT(DISTINCT Invoice) AS orderCount, " +
                        "COUNT(DISTINCT CustomerID) AS uniqueCustomers " +
                        "FROM clean_transactions " +
                        "WHERE CustomerID IS NOT NULL " +
                        "GROUP BY Year, Month " +
                        "ORDER BY Year, Month", nativeQuery = true)
        List<Object[]> calculateMonthlyRevenue();

        /**
         * Total revenue per month for a specific country,
         * plus number of orders and unique customers.
         */
        @Query(value = "SELECT " +
                        "Year AS year, " +
                        "Month AS month, " +
                        "SUM(Quantity * Price) AS totalRevenue, " +
                        "COUNT(DISTINCT Invoice) AS orderCount, " +
                        "COUNT(DISTINCT CustomerID) AS uniqueCustomers " +
                        "FROM clean_transactions " +
                        "WHERE CustomerID IS NOT NULL " +
                        "AND Country = :country " +
                        "GROUP BY Year, Month " +
                        "ORDER BY Year, Month", nativeQuery = true)
        List<Object[]> calculateMonthlyRevenueByCountry(@Param("country") String country);
}
