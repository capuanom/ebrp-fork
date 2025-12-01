import React from 'react';
import Plot from 'react-plotly.js';
import { SegmentData } from '../hooks/useRfmData';

type SegmentDistributionProps = {
  segmentData: SegmentData[];
  segmentColors: Record<string, string>;
};

// Bar chart for segment counts with inline percentages
const SegmentDistribution: React.FC<SegmentDistributionProps> = ({
  segmentData,
  segmentColors,
}) => (
  <div>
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
                  (s) => segmentColors[s.segment] || '#8884d8'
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
);

export default SegmentDistribution;
