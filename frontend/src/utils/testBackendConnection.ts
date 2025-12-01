/**
 * Backend Connection Testing Utility
 *
 * Encapsulates all API connectivity testing logic.
 * Used for diagnostics and health checks of the backend service.
 */

export interface ApiTestResult {
  success: boolean;
  message: string;
  data?: unknown;
  error?: string;
}

export interface BackendDiagnostics {
  customers?: ApiTestResult;
  singleCustomer?: ApiTestResult;
  countries?: ApiTestResult;
  filteredRfm?: ApiTestResult;
  overall: 'success' | 'partial' | 'failed';
}

/**
 * Tests the backend API endpoints and returns diagnostic results
 * @param backendUrl - Base URL for the backend service
 * @returns Promise with diagnostic results for each endpoint
 */
export async function testBackendConnection(
  backendUrl: string = '/api'
): Promise<BackendDiagnostics> {
  const diagnostics: BackendDiagnostics = {
    overall: 'success',
  };

  let failureCount = 0;

  try {
    console.log('=== Testing Backend API ===');

    // Test 1: Get paginated customers
    try {
      console.log('\n1. GET /api/rfm/customers?size=5');
      const customersResponse = await fetch(
        `${backendUrl}/rfm/customers?size=5`
      );
      const customersData = await customersResponse.json();

      diagnostics.customers = {
        success: true,
        message: `Found ${customersData.totalElements} customers (Page ${customersData.currentPage + 1}/${customersData.totalPages})`,
        data: customersData,
      };

      console.log('Response:', customersData);
      console.log(
        `Total Elements: ${customersData.totalElements}, Page: ${customersData.currentPage + 1}/${customersData.totalPages}`
      );

      // Test 2: Get single customer RFM (only if customers exist)
      if (customersData.customers && customersData.customers.length > 0) {
        try {
          const customerId = customersData.customers[0].customerId;
          console.log(`\n2. GET /api/rfm/customer/${customerId}`);

          const customerResponse = await fetch(
            `${backendUrl}/rfm/customer/${customerId}`
          );
          const customerData = await customerResponse.json();

          diagnostics.singleCustomer = {
            success: true,
            message: `Retrieved RFM data for customer ${customerId}`,
            data: customerData,
          };

          console.log('Single Customer RFM:', customerData);
        } catch (error) {
          failureCount++;
          diagnostics.singleCustomer = {
            success: false,
            message: 'Failed to fetch single customer',
            error: error instanceof Error ? error.message : String(error),
          };
          console.error('Single customer test error:', error);
        }
      } else {
        diagnostics.singleCustomer = {
          success: false,
          message: 'No customers available to test single customer endpoint',
        };
      }
    } catch (error) {
      failureCount++;
      diagnostics.customers = {
        success: false,
        message: 'Failed to fetch customers',
        error: error instanceof Error ? error.message : String(error),
      };
      console.error('Customers test error:', error);
    }

    // Test 3: Get available countries
    try {
      console.log('\n3. GET /api/rfm/countries');
      const countriesResponse = await fetch(`${backendUrl}/rfm/countries`);
      const countriesData = await countriesResponse.json();

      diagnostics.countries = {
        success: true,
        message: `Found ${countriesData.length} countries`,
        data: countriesData,
      };

      console.log('Available Countries:', countriesData);

      // Test 4: Filter by country with pagination (only if countries exist)
      if (countriesData && countriesData.length > 0) {
        try {
          const country = countriesData[0];
          console.log(
            `\n4. POST /api/rfm/calculate?size=3 (country: ${country})`
          );

          const filterResponse = await fetch(
            `${backendUrl}/rfm/calculate?size=3`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ country }),
            }
          );
          const filterData = await filterResponse.json();

          diagnostics.filteredRfm = {
            success: true,
            message: `Filtered RFM data for ${country}`,
            data: filterData,
          };

          console.log('Filtered RFM:', filterData);
        } catch (error) {
          failureCount++;
          diagnostics.filteredRfm = {
            success: false,
            message: 'Failed to filter RFM data',
            error: error instanceof Error ? error.message : String(error),
          };
          console.error('Filtered RFM test error:', error);
        }
      } else {
        diagnostics.filteredRfm = {
          success: false,
          message: 'No countries available to test filter endpoint',
        };
      }
    } catch (error) {
      failureCount++;
      diagnostics.countries = {
        success: false,
        message: 'Failed to fetch countries',
        error: error instanceof Error ? error.message : String(error),
      };
      console.error('Countries test error:', error);
    }

    console.log('\n=== API Tests Complete ===');
    console.log('See backend/README.md for full API documentation');

    // Determine overall status based on primary tests (customers and countries)
    const primaryTestsFailed =
      (diagnostics.customers?.success === false ? 1 : 0) +
      (diagnostics.countries?.success === false ? 1 : 0);

    if (failureCount === 0) {
      diagnostics.overall = 'success';
    } else if (primaryTestsFailed >= 2) {
      // Both primary tests failed
      diagnostics.overall = 'failed';
    } else {
      diagnostics.overall = 'partial';
    }
  } catch (error) {
    console.error('Fatal API Error:', error);
    diagnostics.overall = 'failed';
  }

  return diagnostics;
}
