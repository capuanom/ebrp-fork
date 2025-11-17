import React, { useEffect, useMemo, useState } from 'react';
import Plot from 'react-plotly.js';
import RFMExport, { Customer } from '../exportcsv';

const backendUrl =
  process.env.REACT_APP_BACKEND_PROXY || 'http://localhost:8080';

const Visuals: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(''); // yyyy-mm-dd
  const [endDate, setEndDate] = useState<string>(''); // yyyy-mm-dd
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // --- helpers to build filter request body for /api/rfm/calculate ---
  const buildFilterRequest = () => {
    const body: any = {};

    if (selectedCountry) {
      body.country = selectedCountry;
    }

    if (startDate) {
      const d = new Date(startDate);
      body.startYear = d.getFullYear();
      body.startMonth = d.getMonth() + 1; // JS months 0–11
      body.startDay = d.getDate();
    }

    if (endDate) {
      const d = new Date(endDate);
      body.endYear = d.getFullYear();
      body.endMonth = d.getMonth() + 1;
      body.endDay = d.getDate();
    }

    return body;
  };

  // --- initial data load: countries + unfiltered customers ---
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);
        setError(null);

        // 1. fetch list of countries
        const countriesRes = await fetch(`${backendUrl}/api/rfm/countries`);
        if (!countriesRes.ok) throw new Error('Failed to load countries');
        const countriesData: string[] = await countriesRes.json();
        setCountries(countriesData || []);

        // 2. fetch initial customers (unfiltered, first page, larger size)
        const customersRes = await fetch(
          `${backendUrl}/api/rfm/customers?page=0&size=500`
        );
        if (!customersRes.ok) throw new Error('Failed to load customers');
        const customersData = await customersRes.json();
        setCustomers(customersData.customers || []);
      } catch (err: any) {
        console.error(err);
        setError(err.message || 'Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, []);

  // --- apply filters using POST /api/rfm/calculate ---
  const applyFilters = async () => {
    try {
      setLoading(true);
      setError(null);

      const hasFilters = selectedCountry || startDate || endDate;

      // If no filters selected, fall back to plain /customers
      if (!hasFilters) {
        const res = await fetch(
          `${backendUrl}/api/rfm/customers?page=0&size=500`
        );
        if (!res.ok) throw new Error('Failed to load customers');
        const data = await res.json();
        setCustomers(data.customers || []);
        return;
      }

      const body = buildFilterRequest();

      const res = await fetch(
        `${backendUrl}/api/rfm/calculate?page=0&size=500`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      );

      if (!res.ok) throw new Error('Failed to apply filters');
      const data = await res.json();
      setCustomers(data.customers || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to apply filters');
    } finally {
      setLoading(false);
    }
  };

  // --- derived data for segment distribution chart ---
  const segmentData = useMemo(() => {
    const counts: Record<string, number> = {};
    customers.forEach((c) => {
      const key = c.customerSegment || 'Unlabelled';
      counts[key] = (counts[key] || 0) + 1;
    });

    return Object.entries(counts).map(([segment, count]) => ({
      segment,
      count,
    }));
  }, [customers]);

  const segmentColourMap: Record<string, string> = {
    Champions: '#2e7d32',
    Loyal: '#1976d2',
    'At Risk': '#ff9800',
    Hibernating: '#c62828',
    Inactive: '#c62828',
  };

  // --- UI ---
  return (
    <div
      style={{
        paddingTop: '100px', // room for navbar
        paddingLeft: '20px',
        paddingRight: '20px',
        paddingBottom: '40px',
      }}
    >
      <h1 style={{ textAlign: 'center', marginBottom: '10px' }}>
        RFM Visualizations
      </h1>
      <p style={{ textAlign: 'center', marginBottom: '30px', color: '#555' }}>
        Explore customer behaviour by recency, frequency, monetary value, and
        segment.
      </p>

      {/* Filters */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '16px',
          alignItems: 'flex-end',
          marginBottom: '30px',
          backgroundColor: '#f4f6f8',
          padding: '16px',
          borderRadius: '8px',
        }}
      >
        <div style={{ minWidth: '180px' }}>
          <label style={{ display: 'block', marginBottom: '4px' }}>
            Country
          </label>
          <select
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            style={{ width: '100%', padding: '6px' }}
          >
            <option value="">All Countries</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div style={{ minWidth: '180px' }}>
          <label style={{ display: 'block', marginBottom: '4px' }}>
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            style={{ width: '100%', padding: '6px' }}
          />
        </div>

        <div style={{ minWidth: '180px' }}>
          <label style={{ display: 'block', marginBottom: '4px' }}>
            End Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            style={{ width: '100%', padding: '6px' }}
          />
        </div>

        <button
          onClick={applyFilters}
          style={{
            padding: '8px 16px',
            backgroundColor: '#2c3e50',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
          disabled={loading}
        >
          {loading ? 'Applying…' : 'Apply Filters'}
        </button>
      </div>

      {/* Export CSV for current dataset */}
      <div
        style={{
          marginBottom: '30px',
          padding: '16px',
          backgroundColor: '#e8f5e9',
          borderRadius: '8px',
        }}
      >
        <RFMExport customers={customers} />
      </div>

      {error && <p style={{ color: 'red', marginBottom: '20px' }}>{error}</p>}

      {!loading && customers.length === 0 && !error && (
        <p style={{ textAlign: 'center' }}>
          No customers found for the selected filters.
        </p>
      )}

      {/* RFM Scatter / Bubble Chart */}
      {customers.length > 0 && (
        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ marginBottom: '10px' }}>RFM Scatter / Bubble Chart</h2>
          <p style={{ marginTop: 0, marginBottom: '10px', color: '#555' }}>
            X = Recency (days since last purchase, lower is better)
            &nbsp;•&nbsp;Y = Frequency (number of orders) &nbsp;•&nbsp; Bubble
            size = Monetary (total spend) &nbsp;•&nbsp; Colour = Segment
          </p>

          <div style={{ width: '100%', height: '400px' }}>
            <Plot
              data={
                [
                  {
                    x: customers.map((c) => c.recency),
                    y: customers.map((c) => c.frequency),
                    text: customers.map(
                      (c) =>
                        `${c.customerId} (${c.customerSegment || 'Unlabelled'})`
                    ),
                    customdata: customers.map((c) => c.monetary),
                    mode: 'markers',
                    type: 'scatter',
                    marker: {
                      // crude size scaling so bigger spend = bigger bubble
                      size: customers.map((c) => {
                        const m = c.monetary ?? 0;
                        if (m <= 0) return 6;
                        return Math.min(40, 6 + Math.log10(m + 1) * 8);
                      }),
                      color: customers.map(
                        (c) =>
                          segmentColourMap[c.customerSegment || ''] || '#8884d8'
                      ),
                      opacity: 0.8,
                    },
                    hovertemplate:
                      'Customer: %{text}<br>' +
                      'Recency: %{x} days<br>' +
                      'Frequency: %{y} orders<br>' +
                      'Monetary: %{customdata:.2f}<extra></extra>',
                  },
                ] as any
              }
              layout={
                {
                  title: 'RFM Scatter / Bubble Chart',
                  xaxis: {
                    title: 'Recency (days, lower is better)',
                    zeroline: false,
                  },
                  yaxis: {
                    title: 'Frequency (# orders)',
                    zeroline: false,
                  },
                  hovermode: 'closest',
                  margin: { l: 60, r: 30, t: 50, b: 60 },
                  autosize: true,
                } as any
              }
              style={{ width: '100%', height: '100%' }}
              config={{ responsive: true } as any}
            />
          </div>
        </div>
      )}

      {/* Segment Distribution Bar Chart */}
      {segmentData.length > 0 && (
        <div>
          <h2 style={{ marginBottom: '10px' }}>
            Customer Segment Distribution
          </h2>
          <p style={{ marginTop: 0, marginBottom: '10px', color: '#555' }}>
            Number of customers in each RFM segment for the current filters.
          </p>
          <div style={{ width: '100%', height: '300px' }}>
            <Plot
              data={
                [
                  {
                    x: segmentData.map((s) => s.segment),
                    y: segmentData.map((s) => s.count),
                    type: 'bar',
                    marker: {
                      color: segmentData.map(
                        (s) => segmentColourMap[s.segment] || '#8884d8'
                      ),
                    },
                    hovertemplate:
                      'Segment: %{x}<br>Customers: %{y}<extra></extra>',
                  },
                ] as any
              }
              layout={
                {
                  title: 'Customers by Segment',
                  xaxis: { title: 'Segment' },
                  yaxis: { title: 'Number of customers' },
                  margin: { l: 60, r: 30, t: 50, b: 60 },
                  autosize: true,
                } as any
              }
              style={{ width: '100%', height: '100%' }}
              config={{ responsive: true } as any}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Visuals;
