import React from 'react';
import RFMExport, { Customer } from '../exportcsv';
import { SEGMENT_ORDER } from '../hooks/useRfmData';

type FilterBarProps = {
  countries: string[];
  selectedCountry: string;
  onCountryChange: (value: string) => void;
  segmentFilter: string;
  onSegmentFilterChange: (value: string) => void;
  monetaryThreshold: number;
  onMonetaryThresholdChange: (value: number) => void;
  minFrequency: number;
  onMinFrequencyChange: (value: number) => void;
  maxRecency: number;
  onMaxRecencyChange: (value: number) => void;
  topN: number;
  onTopNChange: (value: number) => void;
  onApplyFilters: () => void;
  loading: boolean;
  filteredData: Customer[];
};

// Stateless filter bar for country/segment sliders and CSV export trigger
const FilterBar: React.FC<FilterBarProps> = ({
  countries,
  selectedCountry,
  onCountryChange,
  segmentFilter,
  onSegmentFilterChange,
  monetaryThreshold,
  onMonetaryThresholdChange,
  minFrequency,
  onMinFrequencyChange,
  maxRecency,
  onMaxRecencyChange,
  topN,
  onTopNChange,
  onApplyFilters,
  loading,
  filteredData,
}) => (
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
        onChange={(e) => onCountryChange(e.target.value)}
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
        onChange={(e) => onSegmentFilterChange(e.target.value)}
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
        onChange={(e) => onMonetaryThresholdChange(Number(e.target.value))}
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
        onChange={(e) => onMinFrequencyChange(Number(e.target.value))}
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
        onChange={(e) => onMaxRecencyChange(Number(e.target.value))}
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
        onChange={(e) => onTopNChange(Number(e.target.value))}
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
        onClick={onApplyFilters}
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
);

export default FilterBar;
