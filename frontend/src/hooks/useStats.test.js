import { renderHook, waitFor } from '@testing-library/react';
import { vi } from 'vitest';

vi.mock('../api/client', () => ({ default: vi.fn() }));
import apiFetch from '../api/client';
import useStats from './useStats';

test('returns loading then stats', async () => {
  apiFetch.mockResolvedValue({ adherence_pct: 98, current_streak: 31 });
  const { result } = renderHook(() => useStats());
  expect(result.current.loading).toBe(true);
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.stats.adherence_pct).toBe(98);
});

test('handles fetch error', async () => {
  apiFetch.mockRejectedValue(new Error('fail'));
  const { result } = renderHook(() => useStats());
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.error).toBeTruthy();
});
