import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

export type AnalyticsRange = '7' | '30' | '90' | 'custom';

export function useAnalyticsRange(defaultRange: AnalyticsRange = '30') {
  const [searchParams, setSearchParams] = useSearchParams();

  const range = (searchParams.get('range') as AnalyticsRange) || defaultRange;
  const customStart = searchParams.get('start') ?? '';
  const customEnd = searchParams.get('end') ?? '';

  const queryParams = useMemo(
    () => ({
      range,
      startDate: range === 'custom' ? customStart || undefined : undefined,
      endDate: range === 'custom' ? customEnd || undefined : undefined,
    }),
    [range, customStart, customEnd],
  );

  const setRange = useCallback(
    (next: AnalyticsRange) => {
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev);
        params.set('range', next);
        if (next !== 'custom') {
          params.delete('start');
          params.delete('end');
        }
        return params;
      });
    },
    [setSearchParams],
  );

  const setCustomStart = useCallback(
    (value: string) => {
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev);
        params.set('range', 'custom');
        if (value) params.set('start', value);
        else params.delete('start');
        return params;
      });
    },
    [setSearchParams],
  );

  const setCustomEnd = useCallback(
    (value: string) => {
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev);
        params.set('range', 'custom');
        if (value) params.set('end', value);
        else params.delete('end');
        return params;
      });
    },
    [setSearchParams],
  );

  const rangeQueryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set('range', range);
    if (range === 'custom') {
      if (customStart) params.set('start', customStart);
      if (customEnd) params.set('end', customEnd);
    }
    return params.toString();
  }, [range, customStart, customEnd]);

  return {
    range,
    customStart,
    customEnd,
    queryParams,
    setRange,
    setCustomStart,
    setCustomEnd,
    rangeQueryString,
  };
}
