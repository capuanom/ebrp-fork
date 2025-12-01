import { useCallback, useEffect, useMemo, useState } from 'react';
import { Customer } from '../exportcsv';

const API_BASE = '/api/rfm';

export type MonthlyRevenue = {
  year: number;
  month: number;
  totalRevenue: number;
  orderCount: number;
  uniqueCustomers: number;
};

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

export type SegmentData = {
  segment: string;
  count: number;
  percentage: number;
};

export const SEGMENT_COLORS: Record<string, string> = {
  Champions: '#3b82f6',
  'Loyal Customers': '#22c55e',
  Promising: '#8b5cf6',
  'New Customers': '#06b6d4',
  'Need Attention': '#eab308',
  'At Risk': '#f97316',
  'Lost Customers': '#ef4444',
  Inactive: '#64748b',
};

export const SEGMENT_ORDER = [
  'Champions',
  'Loyal Customers',
  'Promising',
  'New Customers',
  'Need Attention',
  'At Risk',
  'Lost Customers',
  'Inactive',
];

// Centralized hook for fetching RFM data, applying filters, and preparing derived values for charts
const useRfmData = () => {
  const [rfmData, setRfmData] = useState<Customer[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<string>('');
  const [segmentFilter, setSegmentFilter] = useState<string>('All Segments');
  const [monetaryThreshold, setMonetaryThreshold] = useState<number>(0);
  const [minFrequency, setMinFrequency] = useState<number>(1);
  const [maxRecency, setMaxRecency] = useState<number>(700);
  const [topN, setTopN] = useState<number>(500);
  const [monthlyRevenue, setMonthlyRevenue] = useState<MonthlyRevenue[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const buildFilterRequest = useCallback(() => {
    const body: any = {};

    if (selectedCountry) {
      body.country = selectedCountry;
    }

    return body;
  }, [selectedCountry]);

  const loadCustomers = useCallback(
    async (body?: any) => {
      const hasFilters = body && Object.keys(body).length > 0;
      const url = hasFilters
        ? `${API_BASE}/calculate?size=5000`
        : `${API_BASE}/customers?size=5000`;

      const res = await fetch(url, {
        method: hasFilters ? 'POST' : 'GET',
        headers: hasFilters ? { 'Content-Type': 'application/json' } : {},
        body: hasFilters ? JSON.stringify(body) : undefined,
      });

      if (!res.ok) {
        throw new Error('Failed to load customers');
      }

      const data = await res.json();
      setRfmData(data.customers || []);
    },
    [setRfmData]
  );

  const loadMonthlyRevenue = useCallback(
    async (country?: string) => {
      try {
        let revenueUrl = `${API_BASE}/monthly-revenue`;
        if (country) {
          revenueUrl = `${revenueUrl}?country=${encodeURIComponent(country)}`;
        }

        const revenueRes = await fetch(revenueUrl);
        if (!revenueRes.ok) {
          console.warn('Monthly revenue endpoint unavailable or returned error');
          setMonthlyRevenue([]);
          return;
        }
        const revenueData: MonthlyRevenue[] = await revenueRes.json();
        setMonthlyRevenue(revenueData || []);
      } catch (err) {
        console.warn('Failed to load monthly revenue', err);
        setMonthlyRevenue([]);
      }
    },
    [setMonthlyRevenue]
  );

  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const countriesRes = await fetch(`${API_BASE}/countries`);
      if (!countriesRes.ok) throw new Error('Failed to load countries');
      const countriesData: string[] = await countriesRes.json();
      setCountries(countriesData || []);

      await loadCustomers();
      await loadMonthlyRevenue();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [loadCustomers, loadMonthlyRevenue]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const applyFilters = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const hasFilters = !!selectedCountry;

      if (!hasFilters) {
        await loadCustomers();
        await loadMonthlyRevenue();
        return;
      }

      await loadCustomers(buildFilterRequest());
      await loadMonthlyRevenue(selectedCountry);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to apply filters');
    } finally {
      setLoading(false);
    }
  }, [selectedCountry, loadCustomers, buildFilterRequest]);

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

  return {
    applyFilters,
    buildFilterRequest,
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
  };
};

export default useRfmData;
