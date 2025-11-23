// RFMExport.tsx
import React, { useEffect, useState } from 'react';

export type Customer = {
  customerId: number;
  country: string;
  recency: number;
  frequency: number;
  monetary: number;
  rfmScore: number;
  customerSegment: string;
};

type RFMExportProps = {
  // If provided, use these customers instead of fetching
  customers?: Customer[];
  compact?: boolean;
};

const RFMExport: React.FC<RFMExportProps> = ({
  customers: externalCustomers,
  compact = false,
}) => {
  const [customers, setCustomers] = useState<Customer[]>([]);

  // Use either the provided customers (from Visuals) or the ones fetched here
  const data = externalCustomers ?? customers;

  useEffect(() => {
    // If the parent passes customers (e.g., Visuals page), don't fetch
    if (externalCustomers) return;

    fetch('/api/rfm/customers?size=5000')
      .then((res) => res.json())
      .then((data) => setCustomers(data.customers || []))
      .catch((err) => console.error('Failed to fetch RFM data:', err));
  }, [externalCustomers]);

  const downloadCsv = () => {
    if (data.length === 0) return;

    const headers: (keyof Customer)[] = [
      'customerId',
      'country',
      'recency',
      'frequency',
      'monetary',
      'rfmScore',
      'customerSegment',
    ];

    const rows = data.map((c) =>
      headers
        .map((key) => `"${String(c[key]).replace(/"/g, '""')}"`)
        .join(',')
    );

    // Combine header + rows
    const csvContent = [headers.join(','), ...rows].join('\n');

    // Trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'rfm_customers.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      style={
        compact
          ? {
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }
          : undefined
      }
    >
      {compact ? (
        <span style={{ fontWeight: 600 }}>CSV Export</span>
      ) : (
        <h2>RFM Customer Data</h2>
      )}
      <button
        onClick={downloadCsv}
        style={{
          padding: compact ? '8px 12px' : '10px 14px',
          background:
            'linear-gradient(135deg, rgba(59,130,246,0.9) 0%, rgba(34,197,94,0.9) 100%)',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        }}
      >
        Download CSV
      </button>
      {!compact && (
        <p>
          {data.length} customers loaded
          {externalCustomers ? ' (current filters)' : ''}
        </p>
      )}
    </div>
  );
};

export default RFMExport;
