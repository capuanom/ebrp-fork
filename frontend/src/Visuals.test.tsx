import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
// Visuals page test exercises initial fetch path and rendering of charts/export
import Visuals from './Visuals';

// Simple mock dataset matching your Customer type
const mockCustomers = [
  {
    customerId: 1,
    country: 'United Kingdom',
    recency: 10,
    frequency: 5,
    monetary: 150.5,
    rfmScore: 765,
    customerSegment: 'Champions',
  },
  {
    customerId: 2,
    country: 'Germany',
    recency: 40,
    frequency: 2,
    monetary: 80.0,
    rfmScore: 432,
    customerSegment: 'At Risk',
  },
];

describe('Visuals page', () => {
  beforeEach(() => {
    // Mock global fetch for the two calls in useEffect:
    // 1) /api/rfm/countries
    // 2) /api/rfm/customers
    global.fetch = vi
      .fn()
      // First call: countries
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ['United Kingdom', 'Germany'],
      } as Response)
      // Second call: customers
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ customers: mockCustomers }),
      } as Response);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it('loads data and shows charts and export section', async () => {
    render(<Visuals />);

    // Shows loading state first
    expect(screen.getByText(/Loading RFM insights/i)).toBeInTheDocument();

    // Basic heading after data loads
    await waitFor(() =>
      expect(screen.getByText(/RFM Visualizations/i)).toBeInTheDocument()
    );

    // Wait for data-dependent UI to appear
    await waitFor(() =>
      expect(
        screen.getByText(/RFM Scatter \/ Bubble Chart/i)
      ).toBeInTheDocument()
    );

    // Segment distribution chart title
    expect(
      screen.getByText(/Customer Segment Distribution/i)
    ).toBeInTheDocument();

    // Export control should be present in compact mode
    expect(
      screen.getByRole('button', { name: /Download CSV/i })
    ).toBeInTheDocument();

    // Country dropdown options from mocked /countries
    expect(
      screen.getByRole('option', { name: /United Kingdom/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: /Germany/i })
    ).toBeInTheDocument();
  });
});
