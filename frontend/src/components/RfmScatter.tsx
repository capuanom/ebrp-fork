import React from 'react';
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
import { Customer } from '../exportcsv';

type RfmScatterProps = {
  data: Customer[];
  medianRecency: number | null;
  medianFrequency: number | null;
  segmentColors: Record<string, string>;
};

// Custom tooltip keeps scatter hover details consistent with old inline version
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

const RfmScatter: React.FC<RfmScatterProps> = ({
  data,
  medianRecency,
  medianFrequency,
  segmentColors,
}) => (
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
      X = Recency (days since last purchase, lower is better) | Y = Frequency
      (number of orders) | Bubble size = Monetary (total spend) | Colour =
      Segment
    </p>

    <div style={{ width: '100%', height: '400px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 20, right: 30, bottom: 40, left: 50 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            type="number"
            dataKey="recency"
            name="Recency"
            domain={[0, 700]}
            label={{
              value: 'Recency (days since last purchase - lower is better)',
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
          {medianRecency !== null && (
            <ReferenceLine
              x={medianRecency}
              stroke="#aaa"
              strokeDasharray="3 3"
            />
          )}
          {medianFrequency !== null && (
            <ReferenceLine
              y={medianFrequency}
              stroke="#aaa"
              strokeDasharray="3 3"
            />
          )}
          <RechartsTooltip
            content={<ScatterTooltip />}
            cursor={{ stroke: '#ccc', strokeDasharray: '3 3' }}
          />
          <Scatter data={data} name="Customers" shape="circle">
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={segmentColors[entry.customerSegment] || '#8884d8'}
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
);

export default RfmScatter;
