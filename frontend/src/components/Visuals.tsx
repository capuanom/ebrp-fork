import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Brush,
  CartesianGrid,
  ReferenceLine,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  ZAxis,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Plot from 'react-plotly.js';
import RFMExport, { Customer } from '../exportcsv';

// Always use relative /api paths - Vite proxy (dev) or NGINX (prod) handles routing
const API_BASE = '/api/rfm';

interface MonthlyRevenue {
  year: number;
  month: number;
  totalRevenue: number;
  orderCount: number;
  uniqueCustomers: number;
}

const SEGMENT_COLORS: Record<string, string> = {
  Champions: '#3b82f6',
  'Loyal Customers': '#22c55e',
  Promising: '#8b5cf6',
  'New Customers': '#06b6d4',
  'Need Attention': '#eab308',
  'At Risk': '#f97316',
  'Lost Customers': '#ef4444',
  Inactive: '#64748b',
};

const SEGMENT_ORDER = [
  'Champions',
  'Loyal Customers',
  'Promising',
  'New Customers',
  'Need Attention',
  'At Risk',
  'Lost Customers',
  'Inactive',
];

const Spinner = () => (
  <div
    style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '80vh',
      fontSize: '18px',
      color: '#2c3e50',
    }}
  >
    Loading RFM insights...
  </div>
);

const ErrorBanner: React.FC<{ message: string; onRetry?: () => void }> = ({
  message,
  onRetry,
}) => (
  <div
    style={{
      margin: '40px auto',
      maxWidth: '600px',
      backgroundColor: '#ffe6e6',
      color: '#b00020',
      padding: '16px',
      borderRadius: '8px',
      textAlign: 'center',
    }}
  >
    <p style={{ margin: '0 0 12px' }}>{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        style={{
          padding: '8px 14px',
          backgroundColor: '#b00020',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
        }}
      >
        Retry
      </button>
    )}
  </div>
);

const computeMedian = (values: number[]): number | null => {
  const filtered = values
    .filter((v) => typeof v === 'number' && !Number.isNaN(v))
    .sort((a, b) => a - b);

  if (filtered.length === 0) return null;
  const mid = Math.floor(filtered.length / 2);
  return filtered.length % 2 !== 0
    ? filtered[mid]
    : (filtered[mid - 1] + filtered[mid]) / 2;
};

const ScatterTooltip: React.FC<any> = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  return (
    <div
      style={{
        background: 'white',
        border: '1px solid #ddd',
        padding: '10px',
        borderRadius: '6px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
      }}
    >
      <div>Customer: {d.customerId}</div>
      <div>Recency: {d.recency} days</div>
      <div>Frequency: {d.frequency}</div>
      <div>
        Monetary: $
        {Number(d.monetary ?? 0).toLocaleString(undefined, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </div>
      <div>Segment: {d.customerSegment || 'Unlabelled'}</div>
      <div>Country: {d.country || 'Unknown'}</div>
    </div>
  );
};

// Helper for formatting YYYY-MM labels
const formatMonthLabel = (year: number, month: number) => {
  return `${year}-${String(month).padStart(2, '0')}`;
};

const Visuals: React.FC = () => {
  const [rfmData, setRfmData] = useState<Customer[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [segmentFilter, setSegmentFilter] = useState<string>('All Segments');
  const [monetaryThreshold, setMonetaryThreshold] = useState<number>(0);
  const [minFrequency, setMinFrequency] = useState<number>(1);
  const [maxRecency, setMaxRecency] = useState<number>(700);
  const [topN, setTopN] = useState<number>(500);

  // monthly revenue state
  const [monthlyRevenue, setMonthlyRevenue] = useState<MonthlyRevenue[]>([]);

  // --- helpers to build filter request body for /api/rfm/calculate ---
  const buildFilterRequest = () => {
    const body: any = {};

    if (selectedCountry) {
      body.country = selectedCountry;
    }

    return body;
  };

  // DEFENSIVE: load customers
  const loadCustomers = useCallback(async (body?: any) => {
    const hasFilters = !!(body && Object.keys(body).length > 0);
    const url = hasFilters
      ? `${API_BASE}/calculate?size=5000`
      : `${API_BASE}/customers?size=5000`;

    try {
      const res: any = await fetch(url, {
        method: hasFilters ? 'POST' : 'GET',
        headers: hasFilters ? { 'Content-Type': 'application/json' } : {},
        body: hasFilters ? JSON.stringify(body) : undefined,
      });

      if (!res || typeof res.ok !== 'boolean' || !res.ok) {
        // eslint-disable-next-line no-console
        console.warn(
          'Visuals: failed to load customers, falling back to empty list.',
          res
        );
        setRfmData([]);
        return;
      }

      const data = await res.json();
      setRfmData(data.customers || []);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Visuals: error loading customers', err);
      setRfmData([]);
    }
  }, []);

  // DEFENSIVE: load countries
  const loadCountries = useCallback(async () => {
    try {
      const res: any = await fetch(`${API_BASE}/countries`);

      if (!res || typeof res.ok !== 'boolean' || !res.ok) {
        // eslint-disable-next-line no-console
        console.warn(
          'Visuals: failed to load countries, falling back to empty list.',
          res
        );
        setCountries([]);
        return;
      }

      const data: string[] = await res.json();
      setCountries(data || []);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Visuals: error loading countries', err);
      setCountries([]);
    }
  }, []);

  // DEFENSIVE: load monthly revenue (all or per-country)
  const loadMonthlyRevenue = useCallback(
    async (country?: string) => {
      let url = `${API_BASE}/monthly-revenue`;
      if (country && country !== 'All Countries') {
        url = `${API_BASE}/monthly-revenue?country=${encodeURIComponent(
          country
        )}`;
      }

      try {
        const res: any = await fetch(url);

        if (!res || typeof res.ok !== 'boolean' || !res.ok) {
          // eslint-disable-next-line no-console
          console.warn(
            'Visuals: failed to load monthly revenue, falling back to empty list.',
            res
          );
          setMonthlyRevenue([]);
          return;
        }

        const data: MonthlyRevenue[] = await res.json();
        setMonthlyRevenue(data || []);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('Visuals: error loading monthly revenue', err);
        setMonthlyRevenue([]);
      }
    },
    []
  );

  // --- initial data load: countries + unfiltered customers + monthly revenue ---
  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      await Promise.all([
        loadCountries(),
        loadCustomers(),
        loadMonthlyRevenue(),
      ]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [loadCountries, loadCustomers, loadMonthlyRevenue]);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  // --- apply filters using POST /api/rfm/calculate + monthly revenue ---
  const applyFilters = async () => {
    try {
      setLoading(true);
      setError(null);

      const hasFilters = !!selectedCountry;

      if (!hasFilters) {
        await Promise.all([loadCustomers(), loadMonthlyRevenue()]);
        return;
      }

      const body = buildFilterRequest();
      await Promise.all([
        loadCustomers(body),
        loadMonthlyRevenue(selectedCountry),
      ]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to apply filters');
    } finally {
      setLoading(false);
    }
  };

  const filteredData = useMemo(() => {
    let filtered = [...rfmData];

    if (segmentFilter !== 'All Segments') {
      filtered = filtered.filter((c) => c.customerSegment === segmentFilter);
    }

    filtered = filtered.filter(
      (c) =>
        (c.monetary ?? 0) >= monetaryThreshold &&
        (c.frequency ?? 0) >= minFrequency &&
        (c.recency ?? 0) <= maxRecency
    );

    const sorted = [...filtered].sort(
      (a, b) => (b.monetary ?? 0) - (a.monetary ?? 0)
    );
    return sorted.slice(0, topN).map((c) => ({
      ...c,
      bubbleSize: Math.min(25, Math.sqrt(Math.max(c.monetary ?? 0, 0)) / 5),
    }));
  }, [
    rfmData,
    segmentFilter,
    monetaryThreshold,
    minFrequency,
    maxRecency,
    topN,
  ]);

  const filteredMedianRecency = useMemo(
    () => computeMedian(filteredData.map((c) => c.recency)),
    [filteredData]
  );

  const filteredMedianFrequency = useMemo(
    () => computeMedian(filteredData.map((c) => c.frequency)),
    [filteredData]
  );

  // --- derived data for segment distribution chart (reflects current filters) ---
  const segmentData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredData.forEach((c) => {
      const key = c.customerSegment || 'Unlabelled';
      counts[key] = (counts[key] || 0) + 1;
    });

    const total = filteredData.length || 1;
    const ordered = SEGMENT_ORDER.map((segment) => {
      const count = counts[segment] || 0;
      return {
        segment,
        count,
        percentage: Math.round((count / total) * 1000) / 10,
      };
    });

    const extras = Object.entries(counts)
      .filter(([segment]) => !SEGMENT_ORDER.includes(segment))
      .map(([segment, count]) => ({
        segment,
        count,
        percentage: Math.round((count / total) * 1000) / 10,
      }));

    return [...ordered, ...extras];
  }, [filteredData]);

  if (loading) {
    return <Spinner />;
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={loadInitialData} />;
  }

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
      <h1
        style={{
          textAlign: 'center',
          marginBottom: '12px',
          fontSize: '30px',
          letterSpacing: '-0.01em',
        }}
      >
        RFM Visualizations
      </h1>
      <p
        style={{
          textAlign: 'center',
          marginBottom: '32px',
          color: '#555',
          fontSize: '17px',
          lineHeight: 1.6,
        }}
      >
        Explore customer behaviour by recency, frequency, monetary value, and
        segment. Backend also computes monthly revenue over time.
      </p>

      {/* Unified filter bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '16px',
          alignItems: 'flex-end',
          marginBottom: '30px',
          backgroundColor: '#f4f6f8',
          padding: '16px',
          borderRadius: '10px',
          border: '1px solid #e5e7eb',
          fontSize: '15px',
        }}
      >
        <div style={{ minWidth: '180px' }}>
          <label
            style={{
              display: 'block',
              marginBottom: '6px',
              fontWeight: 600,
            }}
          >
            Country (server)
          </label>
          <select
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            style={{ width: '100%', padding: '8px', fontSize: '15px' }}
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
          <label
            style={{
              display: 'block',
              marginBottom: '6px',
              fontWeight: 600,
            }}
          >
            Segment
          </label>
          <select
            value={segmentFilter}
            onChange={(e) => setSegmentFilter(e.target.value)}
            style={{ width: '100%', padding: '8px', fontSize: '15px' }}
          >
            <option value="All Segments">All Segments</option>
            {SEGMENT_ORDER.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div style={{ minWidth: '160px' }}>
          <label
            style={{
              display: 'block',
              marginBottom: '6px',
              fontWeight: 600,
            }}
          >
            Monetary Threshold
          </label>
          <select
            value={monetaryThreshold}
            onChange={(e) => setMonetaryThreshold(Number(e.target.value))}
            style={{ width: '100%', padding: '8px', fontSize: '15px' }}
          >
            {[0, 100, 500, 1000].map((v) => (
              <option key={v} value={v}>
                {`Monetary >= ${v}`}
              </option>
            ))}
          </select>
        </div>

        <div style={{ minWidth: '220px' }}>
          <label
            style={{
              display: 'block',
              marginBottom: '6px',
              fontWeight: 600,
            }}
          >
            Minimum Frequency: {minFrequency}
          </label>
          <input
            type="range"
            min={1}
            max={10}
            value={minFrequency}
            onChange={(e) => setMinFrequency(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div style={{ minWidth: '220px' }}>
          <label
            style={{
              display: 'block',
              marginBottom: '6px',
              fontWeight: 600,
            }}
          >
            Max Recency (days): {maxRecency}
          </label>
          <input
            type="range"
            min={0}
            max={700}
            step={10}
            value={maxRecency}
            onChange={(e) => setMaxRecency(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div style={{ minWidth: '140px' }}>
          <label
            style={{
              display: 'block',
              marginBottom: '6px',
              fontWeight: 600,
            }}
          >
            Top N by Spend
          </label>
          <select
            value={topN}
            onChange={(e) => setTopN(Number(e.target.value))}
            style={{ width: '100%', padding: '8px', fontSize: '15px' }}
          >
            {[50, 100, 250, 500].map((v) => (
              <option key={v} value={v}>
                Top {v}
              </option>
            ))}
          </select>
        </div>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
          <RFMExport customers={filteredData} compact />
          <button
            onClick={applyFilters}
            style={{
              padding: '10px 18px',
              backgroundColor: '#2c3e50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              minWidth: '150px',
            }}
            disabled={loading}
          >
            {loading ? 'Refreshing...' : 'Refresh Country Data'}
          </button>
        </div>
      </div>

      {rfmData.length === 0 && !error && (
        <p style={{ textAlign: 'center', fontSize: '16px' }}>
          No customers found for the selected filters.
        </p>
      )}
      {rfmData.length > 0 && filteredData.length === 0 && (
        <p style={{ textAlign: 'center', fontSize: '16px' }}>
          No customers match the client-side filters above.
        </p>
      )}

      {/* RFM Scatter / Bubble Chart */}
      {filteredData.length > 0 && (
        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ marginBottom: '12px', fontSize: '22px' }}>
            RFM Scatter / Bubble Chart
          </h2>
          <p
            style={{
              marginTop: 0,
              marginBottom: '12px',
              color: '#555',
              fontSize: '16px',
            }}
          >
            X = Recency (days since last purchase, lower is better) | Y =
            Frequency (number of orders) | Bubble size = Monetary (total spend)
            | Colour = Segment
          </p>

          <div style={{ width: '100%', height: '400px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart
                margin={{ top: 20, right: 30, bottom: 40, left: 50 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="recency"
                  name="Recency"
                  domain={[0, 700]}
                  label={{
                    value:
                      'Recency (days since last purchase - lower is better)',
                    position: 'insideBottom',
                    offset: -5,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="frequency"
                  name="Frequency"
                  domain={[0, 'dataMax']}
                  label={{
                    value: 'Frequency (number of orders)',
                    angle: -90,
                    position: 'insideLeft',
                  }}
                />
                <ZAxis type="number" dataKey="bubbleSize" range={[0, 25]} />
                {filteredMedianRecency !== null && (
                  <ReferenceLine
                    x={filteredMedianRecency}
                    stroke="#aaa"
                    strokeDasharray="3 3"
                  />
                )}
                {filteredMedianFrequency !== null && (
                  <ReferenceLine
                    y={filteredMedianFrequency}
                    stroke="#aaa"
                    strokeDasharray="3 3"
                  />
                )}
                <RechartsTooltip
                  content={<ScatterTooltip />}
                  cursor={{ stroke: '#ccc', strokeDasharray: '3 3' }}
                />
                <Scatter data={filteredData} name="Customers" shape="circle">
                  {filteredData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={SEGMENT_COLORS[entry.customerSegment] || '#8884d8'}
                    />
                  ))}
                </Scatter>
                <Brush dataKey="recency" height={20} stroke="#8884d8" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <p style={{ marginTop: '8px', color: '#555' }}>
            Bubble size = Monetary value ($ spent)
          </p>
        </div>
      )}

      {/* Segment Distribution Bar Chart */}
      {filteredData.length > 0 && segmentData.length > 0 && (
        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ marginBottom: '12px', fontSize: '22px' }}>
            Customer Segment Distribution
          </h2>
          <p
            style={{
              marginTop: 0,
              marginBottom: '12px',
              color: '#555',
              fontSize: '16px',
            }}
          >
            Number of customers in each RFM segment for the current filters.
          </p>
          <div style={{ width: '100%', height: '300px' }}>
            <Plot
              data={
                [
                  {
                    x: segmentData.map((s) => s.segment),
                    y: segmentData.map((s) => s.count),
                    text: segmentData.map((s) =>
                      s.count > 0 ? `${s.percentage}%` : ''
                    ),
                    type: 'bar',
                    marker: {
                      color: segmentData.map(
                        (s) => SEGMENT_COLORS[s.segment] || '#8884d8'
                      ),
                    },
                    hovertemplate:
                      'Segment: %{x}<br>Customers: %{y}<br>Share: %{text}<extra></extra>',
                    textposition: 'inside',
                    insidetextanchor: 'middle',
                    textfont: { color: 'white', size: 12 },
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

      {/* Monthly Revenue Chart */}
      {monthlyRevenue.length > 0 && (
        <div>
          <h2 style={{ marginBottom: '10px' }}>Monthly Revenue Over Time</h2>
          <p style={{ marginTop: 0, marginBottom: '10px', color: '#555' }}>
            Total revenue per month, calculated on the backend. If a country is
            selected, this view is filtered to that country.
          </p>
          <div style={{ width: '100%', height: '350px' }}>
            <Plot
              data={
                [
                  // Revenue
                  {
                    x: monthlyRevenue.map((m) =>
                      formatMonthLabel(m.year, m.month)
                    ),
                    y: monthlyRevenue.map((m) => m.totalRevenue),
                    type: 'scatter',
                    mode: 'lines+markers',
                    name: 'Revenue',
                    yaxis: 'y1',
                    hovertemplate:
                      'Month: %{x}<br>Revenue: %{y:.2f}<extra></extra>',
                  },
                  // Orders
                  {
                    x: monthlyRevenue.map((m) =>
                      formatMonthLabel(m.year, m.month)
                    ),
                    y: monthlyRevenue.map((m) => m.orderCount),
                    type: 'scatter',
                    mode: 'lines+markers',
                    name: '# Orders',
                    yaxis: 'y2',
                    hovertemplate: 'Month: %{x}<br>Orders: %{y}<extra></extra>',
                  },
                  // Unique customers
                  {
                    x: monthlyRevenue.map((m) =>
                      formatMonthLabel(m.year, m.month)
                    ),
                    y: monthlyRevenue.map((m) => m.uniqueCustomers),
                    type: 'scatter',
                    mode: 'lines+markers',
                    name: '# Unique Customers',
                    yaxis: 'y2',
                    hovertemplate:
                      'Month: %{x}<br>Unique customers: %{y}<extra></extra>',
                  },
                ] as any
              }
              layout={
                {
                  title: 'Monthly Revenue, Orders, and Unique Customers',
                  xaxis: {
                    title: 'Month',
                    tickangle: -45,
                  },
                  yaxis: {
                    title: 'Total Revenue',
                    zeroline: false,
                  },
                  yaxis2: {
                    title: 'Orders / Customers',
                    overlaying: 'y',
                    side: 'right',
                    zeroline: false,
                  },
                  legend: {
                    orientation: 'h',
                    x: 0,
                    y: 1.15,
                  },
                  margin: { l: 60, r: 60, t: 70, b: 80 },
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