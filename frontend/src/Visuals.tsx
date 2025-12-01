import React from 'react';
import FilterBar from './components/FilterBar';
import MonthlyTrendChart from './components/MonthlyTrendChart';
import RfmScatter from './components/RfmScatter';
import SegmentDistribution from './components/SegmentDistribution';
import useRfmData, { SEGMENT_COLORS } from './hooks/useRfmData';

// Simple full-page loading indicator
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

const Visuals: React.FC = () => {
  // All stateful logic lives in the hook to keep this page a lean composition root
  const {
    applyFilters,
    countries,
    filteredData,
    filteredMedianFrequency,
    filteredMedianRecency,
    loadInitialData,
    loading,
    error,
    maxRecency,
    minFrequency,
    monetaryThreshold,
    rfmData,
    segmentData,
    segmentFilter,
    selectedCountry,
    monthlyRevenue,
    setMaxRecency,
    setMinFrequency,
    setMonetaryThreshold,
    setSegmentFilter,
    setSelectedCountry,
    setTopN,
    topN,
  } = useRfmData();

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
        segment.
      </p>

      {/* Unified filter bar */}
      <FilterBar
        countries={countries}
        selectedCountry={selectedCountry}
        onCountryChange={setSelectedCountry}
        segmentFilter={segmentFilter}
        onSegmentFilterChange={setSegmentFilter}
        monetaryThreshold={monetaryThreshold}
        onMonetaryThresholdChange={setMonetaryThreshold}
        minFrequency={minFrequency}
        onMinFrequencyChange={setMinFrequency}
        maxRecency={maxRecency}
        onMaxRecencyChange={setMaxRecency}
        topN={topN}
        onTopNChange={setTopN}
        onApplyFilters={applyFilters}
        loading={loading}
        filteredData={filteredData}
      />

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
        <RfmScatter
          data={filteredData}
          medianRecency={filteredMedianRecency}
          medianFrequency={filteredMedianFrequency}
          segmentColors={SEGMENT_COLORS}
        />
      )}

      {/* Segment Distribution Bar Chart */}
      {filteredData.length > 0 && segmentData.length > 0 && (
        <SegmentDistribution
          segmentData={segmentData}
          segmentColors={SEGMENT_COLORS}
        />
      )}

      {monthlyRevenue.length > 0 && (
        <MonthlyTrendChart monthlyRevenue={monthlyRevenue} />
      )}
    </div>
  );
};

export default Visuals;
