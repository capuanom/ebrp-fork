package dto;

import models.RfmMetrics;
import java.util.List;

/**
 * DTO for RFM analysis response
 */
public class RfmResponse {

    private List<RfmMetrics> customers;
    private Integer totalCustomers;
    private String appliedFilters;

    // Pagination fields
    private Integer currentPage;
    private Integer pageSize;
    private Integer totalPages;
    private Long totalElements;

    // Constructors
    public RfmResponse() {
    }

    public RfmResponse(List<RfmMetrics> customers, Integer totalCustomers, String appliedFilters) {
        this.customers = customers;
        this.totalCustomers = totalCustomers;
        this.appliedFilters = appliedFilters;
    }

    public RfmResponse(List<RfmMetrics> customers, Integer totalCustomers, String appliedFilters,
            Integer currentPage, Integer pageSize, Integer totalPages, Long totalElements) {
        this.customers = customers;
        this.totalCustomers = totalCustomers;
        this.appliedFilters = appliedFilters;
        this.currentPage = currentPage;
        this.pageSize = pageSize;
        this.totalPages = totalPages;
        this.totalElements = totalElements;
    }

    // Getters and Setters
    public List<RfmMetrics> getCustomers() {
        return customers;
    }

    public void setCustomers(List<RfmMetrics> customers) {
        this.customers = customers;
    }

    public Integer getTotalCustomers() {
        return totalCustomers;
    }

    public void setTotalCustomers(Integer totalCustomers) {
        this.totalCustomers = totalCustomers;
    }

    public String getAppliedFilters() {
        return appliedFilters;
    }

    public void setAppliedFilters(String appliedFilters) {
        this.appliedFilters = appliedFilters;
    }

    public Integer getCurrentPage() {
        return currentPage;
    }

    public void setCurrentPage(Integer currentPage) {
        this.currentPage = currentPage;
    }

    public Integer getPageSize() {
        return pageSize;
    }

    public void setPageSize(Integer pageSize) {
        this.pageSize = pageSize;
    }

    public Integer getTotalPages() {
        return totalPages;
    }

    public void setTotalPages(Integer totalPages) {
        this.totalPages = totalPages;
    }

    public Long getTotalElements() {
        return totalElements;
    }

    public void setTotalElements(Long totalElements) {
        this.totalElements = totalElements;
    }
}
