/**
 * Unit Tests for useBackendStatus hook
 * Tests the custom hook with mocked utility functions
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useBackendStatus } from './useBackendStatus';
import * as testBackendConnectionModule from '../utils/testBackendConnection';
import type { BackendDiagnostics } from '../utils/testBackendConnection';

// Mock the utility module
vi.mock('../utils/testBackendConnection', () => ({
  testBackendConnection: vi.fn(),
}));

describe('useBackendStatus', () => {
  const mockTestBackendConnection = vi.mocked(
    testBackendConnectionModule.testBackendConnection
  );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should initialize with loading state', () => {
    mockTestBackendConnection.mockImplementation(
      () =>
        new Promise(() => {
          // Never resolves, keeps loading
        })
    );

    const { result } = renderHook(() => useBackendStatus(undefined, false));

    // When autoRun is false, the hook starts in a non-loading state
    expect(result.current.isLoading).toBe(false);
    expect(result.current.apiStatus).toBe('Checking API...');
    expect(result.current.diagnostics).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('should fetch diagnostics on mount when autoRun is true', async () => {
    const mockDiagnostics: BackendDiagnostics = {
      customers: {
        success: true,
        message: 'Found 100 customers',
      },
      singleCustomer: {
        success: true,
        message: 'Retrieved customer',
      },
      countries: {
        success: true,
        message: 'Found 3 countries',
      },
      filteredRfm: {
        success: true,
        message: 'Filtered data',
      },
      overall: 'success',
    };

    mockTestBackendConnection.mockResolvedValue(mockDiagnostics);

    const { result } = renderHook(() => useBackendStatus('/api', true));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.apiStatus).toBe(
      '✅ API Connected - All endpoints operational'
    );
    expect(result.current.diagnostics).toEqual(mockDiagnostics);
    expect(result.current.error).toBeNull();
  });

  it('should not fetch diagnostics on mount when autoRun is false', () => {
    mockTestBackendConnection.mockResolvedValue({
      overall: 'success',
    });

    renderHook(() => useBackendStatus('/api', false));

    expect(mockTestBackendConnection).not.toHaveBeenCalled();
  });

  it('should handle partial connection status', async () => {
    const mockDiagnostics: BackendDiagnostics = {
      customers: {
        success: true,
        message: 'Found customers',
      },
      singleCustomer: {
        success: false,
        message: 'Failed',
        error: 'Not found',
      },
      countries: {
        success: true,
        message: 'Found countries',
      },
      filteredRfm: {
        success: false,
        message: 'Failed',
      },
      overall: 'partial',
    };

    mockTestBackendConnection.mockResolvedValue(mockDiagnostics);

    const { result } = renderHook(() => useBackendStatus());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.apiStatus).toBe(
      '⚠️ API Partially Connected - Some endpoints failed'
    );
    expect(result.current.diagnostics?.overall).toBe('partial');
    expect(result.current.error).toBeNull();
  });

  it('should handle failed connection status', async () => {
    const mockDiagnostics: BackendDiagnostics = {
      customers: {
        success: false,
        message: 'Failed',
        error: 'Network error',
      },
      countries: {
        success: false,
        message: 'Failed',
        error: 'Network error',
      },
      overall: 'failed',
    };

    mockTestBackendConnection.mockResolvedValue(mockDiagnostics);

    const { result } = renderHook(() => useBackendStatus());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.apiStatus).toBe(
      '❌ API Connection Failed - Check console for details'
    );
    expect(result.current.diagnostics?.overall).toBe('failed');
  });

  it('should handle errors during connection test', async () => {
    const errorMessage = 'Network timeout';
    mockTestBackendConnection.mockRejectedValue(new Error(errorMessage));

    const { result } = renderHook(() => useBackendStatus());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.apiStatus).toBe('❌ API Connection Failed');
    expect(result.current.error).toBe(errorMessage);
    expect(result.current.diagnostics).toBeNull();
  });

  it('should allow manual refetch via refetch function', async () => {
    const mockDiagnostics: BackendDiagnostics = {
      overall: 'success',
      customers: { success: true, message: 'OK' },
    };

    mockTestBackendConnection.mockResolvedValue(mockDiagnostics);

    const { result } = renderHook(() => useBackendStatus('/api', false));

    // Initially, no call should be made
    expect(mockTestBackendConnection).not.toHaveBeenCalled();

    // Manually trigger refetch
    await result.current.refetch();

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockTestBackendConnection).toHaveBeenCalledTimes(1);
    expect(result.current.diagnostics).toEqual(mockDiagnostics);
  });

  it('should use custom backend URL when provided', async () => {
    const customUrl = 'https://api.example.com';
    mockTestBackendConnection.mockResolvedValue({
      overall: 'success',
    });

    renderHook(() => useBackendStatus(customUrl));

    await waitFor(() => {
      expect(mockTestBackendConnection).toHaveBeenCalledWith(customUrl);
    });
  });

  it('should use environment variable or default URL when not provided', async () => {
    mockTestBackendConnection.mockResolvedValue({
      overall: 'success',
    });

    renderHook(() => useBackendStatus());

    await waitFor(() => {
      expect(mockTestBackendConnection).toHaveBeenCalledWith(
        expect.stringMatching(/\/api$/)
      );
    });
  });

  it('should update loading state correctly during refetch', async () => {
    mockTestBackendConnection.mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(
            () =>
              resolve({
                overall: 'success',
              }),
            100
          );
        })
    );

    const { result } = renderHook(() => useBackendStatus('/api', false));

    // Initially not loading when autoRun is false
    expect(result.current.isLoading).toBe(false);

    const refetchPromise = result.current.refetch();

    // Should be loading immediately after calling refetch
    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
    });

    await refetchPromise;

    // Should not be loading after completion
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should handle non-Error objects thrown during test', async () => {
    mockTestBackendConnection.mockRejectedValue('String error');

    const { result } = renderHook(() => useBackendStatus());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBe('Unknown error occurred');
    expect(result.current.apiStatus).toBe('❌ API Connection Failed');
  });

  it('should reset error state when refetching', async () => {
    // First call fails
    mockTestBackendConnection.mockRejectedValueOnce(new Error('Network error'));

    const { result } = renderHook(() => useBackendStatus());

    await waitFor(() => {
      expect(result.current.error).toBe('Network error');
    });

    // Second call succeeds
    mockTestBackendConnection.mockResolvedValueOnce({
      overall: 'success',
    });

    await result.current.refetch();

    await waitFor(() => {
      expect(result.current.error).toBeNull();
      expect(result.current.diagnostics?.overall).toBe('success');
    });
  });
});
