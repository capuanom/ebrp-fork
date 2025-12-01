package controllers;

import com.fasterxml.jackson.databind.ObjectMapper;
import dto.MonthlyRevenue;
import dto.RfmFilterRequest;
import dto.RfmResponse;
import models.RfmMetrics;
import services.RfmService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Arrays;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(RfmController.class)
@ContextConfiguration(classes = TestConfig.class)
public class RfmControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private RfmService rfmService;

    private RfmMetrics sampleMetrics;
    private RfmResponse sampleResponse;
    private List<MonthlyRevenue> sampleMonthlyRevenue;

    @BeforeEach
    public void setUp() {
        sampleMetrics = new RfmMetrics(12345L, "United Kingdom", 30, 25, 2500.0);

        List<RfmMetrics> metricsList = Arrays.asList(
                sampleMetrics,
                new RfmMetrics(67890L, "France", 45, 15, 1500.0)
        );

        sampleResponse = new RfmResponse(metricsList, 2, "None");

        // Monthly revenue sample data
        sampleMonthlyRevenue = Arrays.asList(
                new MonthlyRevenue(2009, 12, 663272.05, 1900L, 1045L),
                new MonthlyRevenue(2010, 1, 531952.90, 1500L, 800L)
        );
    }

    @Test
    public void testGetAllCustomersRfm() throws Exception {
        // Arrange
        when(rfmService.calculateAllCustomersRfm(any(Pageable.class))).thenReturn(sampleResponse);

        // Act & Assert
        mockMvc.perform(get("/api/rfm/customers"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.totalCustomers").value(2))
                .andExpect(jsonPath("$.customers[0].customerId").value(12345))
                .andExpect(jsonPath("$.customers[0].country").value("United Kingdom"));
    }

    @Test
    public void testCalculateFilteredRfm() throws Exception {
        // Arrange
        RfmFilterRequest filter = new RfmFilterRequest();
        filter.setCountry("United Kingdom");

        RfmResponse filteredResponse = new RfmResponse(
                Arrays.asList(sampleMetrics),
                1,
                "Country: United Kingdom"
        );

        when(rfmService.calculateFilteredRfm(any(RfmFilterRequest.class), any(Pageable.class)))
                .thenReturn(filteredResponse);

        // Act & Assert
        mockMvc.perform(post("/api/rfm/calculate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(filter)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCustomers").value(1))
                .andExpect(jsonPath("$.appliedFilters").value("Country: United Kingdom"));
    }

    @Test
    public void testGetCustomerRfm() throws Exception {
        // Arrange
        Long customerId = 12345L;
        when(rfmService.calculateCustomerRfm(customerId)).thenReturn(sampleMetrics);

        // Act & Assert
        mockMvc.perform(get("/api/rfm/customer/{customerId}", customerId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerId").value(12345))
                .andExpect(jsonPath("$.recency").value(30))
                .andExpect(jsonPath("$.frequency").value(25))
                .andExpect(jsonPath("$.monetary").value(2500.0))
                .andExpect(jsonPath("$.country").value("United Kingdom"));
    }

    @Test
    public void testGetCustomerRfm_NotFound() throws Exception {
        // Arrange
        Long customerId = 99999L;
        when(rfmService.calculateCustomerRfm(customerId)).thenReturn(null);

        // Act & Assert
        mockMvc.perform(get("/api/rfm/customer/{customerId}", customerId))
                .andExpect(status().isNotFound());
    }

    @Test
    public void testGetCustomerRfmFiltered() throws Exception {
        // Arrange
        Long customerId = 12345L;
        RfmFilterRequest filter = new RfmFilterRequest();
        filter.setCountry("United Kingdom");

        when(rfmService.calculateCustomerRfm(eq(customerId), any(RfmFilterRequest.class)))
                .thenReturn(sampleMetrics);

        // Act & Assert
        mockMvc.perform(post("/api/rfm/customer/{customerId}", customerId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(filter)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerId").value(12345));
    }

    @Test
    public void testGetAllCountries() throws Exception {
        // Arrange
        List<String> countries = Arrays.asList("United Kingdom", "France", "Germany", "Spain");
        when(rfmService.getAllCountries()).thenReturn(countries);

        // Act & Assert
        mockMvc.perform(get("/api/rfm/countries"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0]").value("United Kingdom"))
                .andExpect(jsonPath("$[1]").value("France"))
                .andExpect(jsonPath("$[2]").value("Germany"))
                .andExpect(jsonPath("$[3]").value("Spain"));
    }

    @Test
    public void testGetMonthlyRevenue() throws Exception {
        // Arrange
        when(rfmService.getMonthlyRevenue()).thenReturn(sampleMonthlyRevenue);

        // Act & Assert
        mockMvc.perform(get("/api/rfm/monthly-revenue"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$[0].year").value(2009))
                .andExpect(jsonPath("$[0].month").value(12))
                .andExpect(jsonPath("$[0].totalRevenue").value(663272.05))
                .andExpect(jsonPath("$[0].orderCount").value(1900))
                .andExpect(jsonPath("$[0].uniqueCustomers").value(1045))
                .andExpect(jsonPath("$[1].year").value(2010))
                .andExpect(jsonPath("$[1].month").value(1))
                .andExpect(jsonPath("$[1].totalRevenue").value(531952.90))
                .andExpect(jsonPath("$[1].orderCount").value(1500))
                .andExpect(jsonPath("$[1].uniqueCustomers").value(800));
    }

    @Test
    public void testGetMonthlyRevenueByCountry() throws Exception {
        // Arrange
        String country = "United Kingdom";
        List<MonthlyRevenue> ukMonthly = List.of(
                new MonthlyRevenue(2010, 1, 399196.63, 1200L, 800L)
        );

        when(rfmService.getMonthlyRevenueByCountry(country)).thenReturn(ukMonthly);

        // Act & Assert
        mockMvc.perform(get("/api/rfm/monthly-revenue")
                        .param("country", country))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$[0].year").value(2010))
                .andExpect(jsonPath("$[0].month").value(1))
                .andExpect(jsonPath("$[0].totalRevenue").value(399196.63))
                .andExpect(jsonPath("$[0].orderCount").value(1200))
                .andExpect(jsonPath("$[0].uniqueCustomers").value(800));
    }
}