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
}
