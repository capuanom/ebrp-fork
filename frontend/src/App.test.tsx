test('Basic test', () => {
  expect(true).toBe(true);
});

import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App routing', () => {
  it('renders the home landing page by default', () => {
    // Simulate being on "/"
    window.history.pushState({}, '', '/');

    render(<App />);

    expect(
      screen.getByText(/From large and overwhelming spreadsheets/i)
    ).toBeInTheDocument();
  });

  it('renders the Visuals page when navigating to /visuals', () => {
    // Simulate being on "/visuals"
    window.history.pushState({}, '', '/visuals');

    render(<App />);

    expect(
      screen.getByText(/RFM Visualizations/i)
    ).toBeInTheDocument();
  });
});
