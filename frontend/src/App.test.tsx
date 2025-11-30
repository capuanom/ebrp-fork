import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import App from './App';

// Mock the useBackendStatus hook
vi.mock('./hooks/useBackendStatus', () => ({
  useBackendStatus: vi.fn(() => ({
    apiStatus: '✅ API Connected - All endpoints operational',
    diagnostics: {
      overall: 'success',
      customers: { success: true, message: 'Found 100 customers' },
      countries: { success: true, message: 'Found 3 countries' },
    },
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  })),
}));

// Mock react-router-dom to use MemoryRouter instead of BrowserRouter
vi.mock('react-router-dom', async () => {
  const actual =
    await vi.importActual<typeof import('react-router-dom')>(
      'react-router-dom'
    );
  return {
    ...actual,
    BrowserRouter: ({ children }: { children: React.ReactNode }) => {
      const { MemoryRouter } = actual;
      return <MemoryRouter>{children}</MemoryRouter>;
    },
  };
});

describe('App routing', () => {
  it('renders the home landing page by default', () => {
    render(<App />);

    expect(
      screen.getByText(/RFM Customer Insights Dashboard/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /A simple, intuitive tool for exploring customer behaviour/i
      )
    ).toBeInTheDocument();
  });

  it('has navigation links', () => {
    render(<App />);

    // Check that navigation elements are present
    expect(screen.getByRole('link', { name: /Home/i })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /^Visuals$/i })
    ).toBeInTheDocument();
  });
});
