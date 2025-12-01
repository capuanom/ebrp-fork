import React from 'react';
import Plot from 'react-plotly.js';
import { MonthlyRevenue } from '../hooks/useRfmData';

type MonthlyTrendChartProps = {
  monthlyRevenue: MonthlyRevenue[];
};

const formatMonthLabel = (year: number, month: number) =>
  `${year}-${String(month).padStart(2, '0')}`;

// Line chart for monthly revenue, orders, and unique customers
const MonthlyTrendChart: React.FC<MonthlyTrendChartProps> = ({
  monthlyRevenue,
}) => {
  if (!monthlyRevenue.length) return null;

  const monthLabels = monthlyRevenue.map((m) =>
    formatMonthLabel(m.year, m.month)
  );

  return (
    <div>
      <h2 style={{ marginBottom: '10px' }}>Monthly Revenue Over Time</h2>
      <p style={{ marginTop: 0, marginBottom: '10px', color: '#555' }}>
        Total revenue per month. When a country is selected, this view is
        filtered to that country.
      </p>
      <div style={{ width: '100%', height: '350px' }}>
        <Plot
          data={
            [
              {
                x: monthLabels,
                y: monthlyRevenue.map((m) => m.totalRevenue),
                type: 'scatter',
                mode: 'lines+markers',
                name: 'Revenue',
                yaxis: 'y1',
                hovertemplate:
                  'Month: %{x}<br>Revenue: %{y:.2f}<extra></extra>',
              },
              {
                x: monthLabels,
                y: monthlyRevenue.map((m) => m.orderCount),
                type: 'scatter',
                mode: 'lines+markers',
                name: '# Orders',
                yaxis: 'y2',
                hovertemplate: 'Month: %{x}<br>Orders: %{y}<extra></extra>',
              },
              {
                x: monthLabels,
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
              xaxis: { title: 'Month', tickangle: -45 },
              yaxis: { title: 'Total Revenue', zeroline: false },
              yaxis2: {
                title: 'Orders / Customers',
                overlaying: 'y',
                side: 'right',
                zeroline: false,
              },
              legend: { orientation: 'h', x: 0, y: 1.15 },
              margin: { l: 60, r: 60, t: 70, b: 80 },
              autosize: true,
            } as any
          }
          style={{ width: '100%', height: '100%' }}
          config={{ responsive: true } as any}
        />
      </div>
    </div>
  );
};

export default MonthlyTrendChart;
