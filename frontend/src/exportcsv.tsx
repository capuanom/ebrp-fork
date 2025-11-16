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

const RFMExport: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    fetch('http://localhost:8080/api/rfm/customers?size=500')
      .then((res) => res.json())
      .then((data) => setCustomers(data.customers))
      .catch((err) => console.error('Failed to fetch RFM data:', err));
  }, []);

  const exportCSV = () => {
    if (customers.length === 0) return;

    // Create CSV header
    const headers = Object.keys(customers[0]).join(',');

    // Convert each customer to CSV row
    const rows = customers.map((c) =>
      Object.values(c)
        .map((value) => `"${value}"`) // Wrap values in quotes
        .join(',')
    );

    // Combine header + rows
    const csvContent = [headers, ...rows].join('\n');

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
    <div>
      <h2>RFM Customer Data</h2>
      <button onClick={exportCSV}>Export CSV</button>
      <p>{customers.length} customers loaded</p>
    </div>
  );
};

export default RFMExport;
