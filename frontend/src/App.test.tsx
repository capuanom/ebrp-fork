import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import App from './App';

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
      screen.getByText(/From large and overwhelming spreadsheets/i)
    ).toBeInTheDocument();
  });

  it('has navigation links', () => {
    render(<App />);

    // Check that navigation elements are present
    expect(screen.getByText(/Home/i)).toBeInTheDocument();
    expect(screen.getByText(/Visuals/i)).toBeInTheDocument();
  });
});
