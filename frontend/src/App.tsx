// import './index.css';
// import { useEffect, useState } from 'react';
// import RFMExport from './exportcsv';
import './index.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Navbar from './components/Navbar';
import Visuals from './components/Visuals';

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        {/* Landing Page */}
        <Route
          path="/"
          element={
            <main
              style={{
                display: 'flex',
                justifyContent: 'center',
                flexDirection: 'column',
                alignItems: 'center',
                minHeight: '100vh',
                padding: '48px 22px',
                overflowY: 'auto',
                paddingTop: '100px', // makes room for navbar
                background:
                  'radial-gradient(circle at 20% 20%, #eef2ff 0, transparent 26%), radial-gradient(circle at 80% 10%, #e0f2fe 0, transparent 24%), radial-gradient(circle at 50% 80%, #ecfeff 0, transparent 32%)',
              }}
            >
              <section
                style={{
                  maxWidth: '820px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '14px',
                }}
              >
                <img
                  src="splash.png"
                  alt="RFM dashboard splash"
                  style={{ width: '230px', height: '230px' }}
                />
                <h1
                  style={{
                    fontSize: '44px',
                    marginBottom: '10px',
                    lineHeight: 1.08,
                    letterSpacing: '-0.025em',
                  }}
                >
                  RFM Customer Insights Dashboard
                </h1>
                <p
                  style={{
                    fontSize: '22px',
                    color: '#374151',
                    marginBottom: '18px',
                    lineHeight: 1.6,
                  }}
                >
                  A simple, intuitive tool for exploring customer behaviour
                  through Recency, Frequency, and Monetary (RFM) analytics.
                </p>

                <p
                  style={{
                    color: '#4b5563',
                    lineHeight: 1.7,
                    fontSize: '18px',
                    marginBottom: '6px',
                  }}
                >
                  Welcome to our RFM analytics dashboard. This tool helps
                  product analysts, marketers, and business stakeholders
                  understand customer value, spending habits, and engagement
                  levels. By combining real transaction data with interactive
                  visualizations, the dashboard makes it easy to identify
                  high-value customers, spot segments at risk of churn, and
                  explore behavioural patterns across different markets.
                </p>

                <p
                  style={{
                    color: '#4b5563',
                    lineHeight: 1.7,
                    fontSize: '18px',
                  }}
                >
                  Using RFM methodology, the dashboard measures how recently
                  customers purchased, how often they shop, and how much they
                  spend. These metrics are transformed into clear customer
                  segments - such as Champions, Loyal Customers, Promising, and
                  At Risk - helping teams make data-driven decisions about
                  promotions, retention strategies, and personalized outreach.
                </p>
              </section>

              <section
                style={{
                  maxWidth: '820px',
                  width: '100%',
                  marginTop: '28px',
                  backgroundColor: '#ffffff',
                  borderRadius: '14px',
                  padding: '24px',
                  boxShadow: '0 14px 32px rgba(0,0,0,0.08)',
                }}
              >
                <h3
                  style={{
                    marginTop: 0,
                    marginBottom: '14px',
                    fontSize: '24px',
                    color: '#111827',
                  }}
                >
                  What you can do
                </h3>
                <ul
                  style={{
                    paddingLeft: '22px',
                    lineHeight: 1.7,
                    color: '#374151',
                    fontSize: '18px',
                  }}
                >
                  <li>
                    Interactive RFM Scatter Chart showing customer recency,
                    frequency, spend level, and segment classification
                  </li>
                  <li>
                    Dynamic filters for country, segment, monetary value,
                    recency, and purchase frequency
                  </li>
                  <li>
                    Customer Segment Distribution with percentage breakdowns
                  </li>
                  <li>
                    Top-N spending analysis for identifying key revenue-driving
                    customers
                  </li>
                  <li>
                    Downloadable CSV export for further analysis and reporting
                  </li>
                  <li>
                    Real data from a live analytics API updated automatically
                    when filters change
                  </li>
                </ul>
              </section>

              <section
                style={{
                  marginTop: '28px',
                  textAlign: 'center',
                }}
              >
                <p
                  style={{
                    color: '#4b5563',
                    marginBottom: '14px',
                    fontSize: '18px',
                  }}
                >
                  Get started by exploring your customer base in the interactive
                  visuals section.
                </p>
                <a
                  href="/visuals"
                  style={{
                    display: 'inline-block',
                    padding: '13px 20px',
                    background:
                      'linear-gradient(135deg, #2563eb 0%, #22c55e 100%)',
                    color: 'white',
                    borderRadius: '10px',
                    textDecoration: 'none',
                    fontWeight: 600,
                    fontSize: '16px',
                    boxShadow: '0 10px 24px rgba(37,99,235,0.35)',
                  }}
                >
                  Explore Visualizations
                </a>
              </section>
            </main>
          }
        />
        {/* Visuals Page */}
        <Route path="/visuals" element={<Visuals />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
