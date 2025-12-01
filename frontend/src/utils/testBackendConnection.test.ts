/**
 * Unit Tests for testBackendConnection utility
 * Tests backend API connectivity testing with mocked fetch
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { testBackendConnection } from './testBackendConnection';

describe('testBackendConnection', () => {
  // Save original fetch and console methods
  const originalFetch = global.fetch;
  const originalConsoleLog = console.log;
  const originalConsoleError = console.error;

  beforeEach(() => {
    // Mock console to avoid cluttering test output
    console.log = vi.fn();
    console.error = vi.fn();
  });

  afterEach(() => {
    // Restore original implementations
    global.fetch = originalFetch;
    console.log = originalConsoleLog;
    console.error = originalConsoleError;
  });

  it('should return success diagnostics when all API calls succeed', async () => {
    // Mock successful responses
    global.fetch = vi.fn((url: string | URL | Request) => {
      const urlString = url.toString();

      if (urlString.includes('/rfm/customers?size=5')) {
        return Promise.resolve({
          json: () =>
            Promise.resolve({
              customers: [{ customerId: '12345' }],
              totalElements: 100,
              currentPage: 0,
              totalPages: 20,
            }),
        } as Response);
      }

      if (urlString.includes('/rfm/customer/12345')) {
        return Promise.resolve({
          json: () =>
            Promise.resolve({
              customerId: '12345',
              recency: 10,
              frequency: 5,
              monetary: 1000,
            }),
        } as Response);
      }

      if (urlString.includes('/rfm/countries')) {
        return Promise.resolve({
          json: () => Promise.resolve(['United Kingdom', 'France', 'Germany']),
        } as Response);
      }

      if (urlString.includes('/rfm/calculate')) {
        return Promise.resolve({
          json: () =>
            Promise.resolve({
              customers: [{ customerId: '12345', segment: 'Champions' }],
              totalElements: 50,
            }),
        } as Response);
      }

      return Promise.reject(new Error('Unknown URL'));
    }) as typeof fetch;

    const diagnostics = await testBackendConnection('/api');

    expect(diagnostics.overall).toBe('success');
    expect(diagnostics.customers?.success).toBe(true);
    expect(diagnostics.singleCustomer?.success).toBe(true);
    expect(diagnostics.countries?.success).toBe(true);
    expect(diagnostics.filteredRfm?.success).toBe(true);
  });

  it('should return partial status when some API calls fail', async () => {
    global.fetch = vi.fn((url: string | URL | Request) => {
      const urlString = url.toString();

      if (urlString.includes('/rfm/customers?size=5')) {
        return Promise.resolve({
          json: () =>
            Promise.resolve({
              customers: [{ customerId: '12345' }],
              totalElements: 100,
              currentPage: 0,
              totalPages: 20,
            }),
        } as Response);
      }

      if (urlString.includes('/rfm/customer/12345')) {
        return Promise.reject(new Error('Customer not found'));
      }

      if (urlString.includes('/rfm/countries')) {
        return Promise.resolve({
          json: () => Promise.resolve(['United Kingdom']),
        } as Response);
      }

      if (urlString.includes('/rfm/calculate')) {
        return Promise.resolve({
          json: () => Promise.resolve({ customers: [], totalElements: 0 }),
        } as Response);
      }

      return Promise.reject(new Error('Unknown URL'));
    }) as typeof fetch;

    const diagnostics = await testBackendConnection('/api');

    expect(diagnostics.overall).toBe('partial');
    expect(diagnostics.customers?.success).toBe(true);
    expect(diagnostics.singleCustomer?.success).toBe(false);
    expect(diagnostics.countries?.success).toBe(true);
  });

  it('should return failed status when all API calls fail', async () => {
    global.fetch = vi.fn(() =>
      Promise.reject(new Error('Network error'))
    ) as typeof fetch;

    const diagnostics = await testBackendConnection('/api');

    expect(diagnostics.overall).toBe('failed');
    expect(diagnostics.customers?.success).toBe(false);
    expect(diagnostics.countries?.success).toBe(false);
  });

  it('should handle empty customer list gracefully', async () => {
    global.fetch = vi.fn((url: string | URL | Request) => {
      const urlString = url.toString();

      if (urlString.includes('/rfm/customers?size=5')) {
        return Promise.resolve({
          json: () =>
            Promise.resolve({
              customers: [],
              totalElements: 0,
              currentPage: 0,
              totalPages: 0,
            }),
        } as Response);
      }

      if (urlString.includes('/rfm/countries')) {
        return Promise.resolve({
          json: () => Promise.resolve(['United Kingdom']),
        } as Response);
      }

      if (urlString.includes('/rfm/calculate')) {
        return Promise.resolve({
          json: () => Promise.resolve({ customers: [], totalElements: 0 }),
        } as Response);
      }

      return Promise.reject(new Error('Unknown URL'));
    }) as typeof fetch;

    const diagnostics = await testBackendConnection('/api');

    expect(diagnostics.customers?.success).toBe(true);
    expect(diagnostics.singleCustomer?.success).toBe(false);
    expect(diagnostics.singleCustomer?.message).toContain(
      'No customers available'
    );
  });

  it('should handle empty countries list gracefully', async () => {
    global.fetch = vi.fn((url: string | URL | Request) => {
      const urlString = url.toString();

      if (urlString.includes('/rfm/customers?size=5')) {
        return Promise.resolve({
          json: () =>
            Promise.resolve({
              customers: [{ customerId: '12345' }],
              totalElements: 1,
              currentPage: 0,
              totalPages: 1,
            }),
        } as Response);
      }

      if (urlString.includes('/rfm/customer/12345')) {
        return Promise.resolve({
          json: () =>
            Promise.resolve({
              customerId: '12345',
              recency: 10,
              frequency: 5,
              monetary: 1000,
            }),
        } as Response);
      }

      if (urlString.includes('/rfm/countries')) {
        return Promise.resolve({
          json: () => Promise.resolve([]),
        } as Response);
      }

      return Promise.reject(new Error('Unknown URL'));
    }) as typeof fetch;

    const diagnostics = await testBackendConnection('/api');

    expect(diagnostics.countries?.success).toBe(true);
    expect(diagnostics.filteredRfm?.success).toBe(false);
    expect(diagnostics.filteredRfm?.message).toContain(
      'No countries available'
    );
  });

  it('should use default backend URL when none provided', async () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const fetchSpy = vi.fn((url: string | URL | Request) => {
      return Promise.resolve({
        json: () =>
          Promise.resolve({
            customers: [],
            totalElements: 0,
            currentPage: 0,
            totalPages: 0,
          }),
      } as Response);
    }) as typeof fetch;

    global.fetch = fetchSpy;

    await testBackendConnection();

    // Check that fetch was called with default /api prefix
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/rfm/'));
  });

  it('should include error messages in failed diagnostics', async () => {
    const errorMessage = 'Connection timeout';
    global.fetch = vi.fn(() =>
      Promise.reject(new Error(errorMessage))
    ) as typeof fetch;

    const diagnostics = await testBackendConnection('/api');

    expect(diagnostics.customers?.error).toBe(errorMessage);
    expect(diagnostics.countries?.error).toBe(errorMessage);
  });

  it('should log diagnostic information to console', async () => {
    const consoleLogSpy = vi.fn();
    console.log = consoleLogSpy;

    global.fetch = vi.fn(() =>
      Promise.resolve({
        json: () =>
          Promise.resolve({
            customers: [],
            totalElements: 0,
            currentPage: 0,
            totalPages: 0,
          }),
      } as Response)
    ) as typeof fetch;

    await testBackendConnection('/api');

    expect(consoleLogSpy).toHaveBeenCalledWith(
      expect.stringContaining('Testing Backend API')
    );
    expect(consoleLogSpy).toHaveBeenCalledWith(
      expect.stringContaining('API Tests Complete')
    );
  });
});
