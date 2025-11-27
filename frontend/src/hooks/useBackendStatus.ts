/**
 * Custom Hook: useBackendStatus
 *
 * Provides UI-friendly state for backend API connectivity testing.
 * Separates backend diagnostics logic from UI components.
 */

import { useEffect, useState } from 'react';
import {
  testBackendConnection,
  BackendDiagnostics,
} from '../utils/testBackendConnection';

export interface BackendStatusState {
  /** Current API status message for display */
  apiStatus: string;
  /** Detailed diagnostic results from backend tests */
  diagnostics: BackendDiagnostics | null;
  /** Whether the tests are currently running */
  isLoading: boolean;
  /** Error message if tests completely failed */
  error: string | null;
}

/**
 * Hook to test and monitor backend API connectivity
 * @param backendUrl - Optional backend URL (defaults to environment variable or /api)
 * @param autoRun - Whether to automatically run tests on mount (default: true)
 * @returns Backend status state and diagnostics
 */
export function useBackendStatus(
  backendUrl?: string,
  autoRun: boolean = true
): BackendStatusState & { refetch: () => Promise<void> } {
  const [state, setState] = useState<BackendStatusState>({
    apiStatus: 'Checking API...',
    diagnostics: null,
    isLoading: autoRun, // Only set to loading if autoRun is true
    error: null,
  });

  const runTests = async () => {
    setState((prev) => ({
      ...prev,
      isLoading: true,
      error: null,
      apiStatus: 'Checking API...',
    }));

    try {
      const url = backendUrl || process.env.BACKEND_PROXY || '/api';
      const diagnostics = await testBackendConnection(url);

      // Generate user-friendly status message
      let apiStatus: string;
      switch (diagnostics.overall) {
        case 'success':
          apiStatus = '✅ API Connected - All endpoints operational';
          break;
        case 'partial':
          apiStatus = '⚠️ API Partially Connected - Some endpoints failed';
          break;
        case 'failed':
          apiStatus = '❌ API Connection Failed - Check console for details';
          break;
        default:
          apiStatus = 'Unknown API status';
      }

      setState({
        apiStatus,
        diagnostics,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error occurred';

      setState({
        apiStatus: '❌ API Connection Failed',
        diagnostics: null,
        isLoading: false,
        error: errorMessage,
      });

      console.error('Backend status check failed:', error);
    }
  };

  useEffect(() => {
    if (autoRun) {
      runTests();
    }
  }, [backendUrl, autoRun]);

  return {
    ...state,
    refetch: runTests,
  };
}
