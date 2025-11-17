import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import RFMExport, { Customer } from './exportcsv';

const mockCustomers: Customer[] = [
  {
    customerId: 1,
    country: 'Canada',
    recency: 5,
    frequency: 3,
    monetary: 120,
    rfmScore: 777,
    customerSegment: 'Champions',
  },
];

describe('RFMExport', () => {
  it('renders title, export button, and customer count', () => {
    render(<RFMExport customers={mockCustomers} />);

    expect(screen.getByText(/RFM Customer Data/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Export CSV/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/1 customers loaded/i)
    ).toBeInTheDocument();
  });
});
