import { renderHook, act, waitFor } from '@testing-library/react';
import { useDay } from './useDay.js';

vi.mock('../api/days.js', () => ({
  getDay: vi.fn().mockResolvedValue({ day_number: 1, workout1: 0, workout2: 0, diet: 0, water_cups: 0, reading: 0, photo_path: null, notes: '', pages_read: 0, book: '', bonus_completions: [] }),
  putDay: vi.fn().mockResolvedValue({ day_number: 1, workout1: 1, workout2: 0, diet: 0, water_cups: 0, reading: 0, photo_path: null, notes: '', pages_read: 0, book: '', bonus_completions: [] }),
  uploadPhoto: vi.fn().mockResolvedValue({ photo_url: '/api/photos/1/1/day_1.jpg' }),
}));

vi.mock('../api/bonusTasks.js', () => ({
  toggleCompletion: vi.fn().mockResolvedValue({}),
}));

test('load fetches day by number', async () => {
  const { result } = renderHook(() => useDay(1));
  await act(async () => { await result.current.load(); });
  expect(result.current.day).toMatchObject({ day_number: 1 });
});

test('updateDay optimistically updates state', async () => {
  const { result } = renderHook(() => useDay(1));
  await act(async () => { await result.current.load(); });
  await act(async () => { await result.current.updateDay({ workout1: 1 }); });
  const { putDay } = await import('../api/days.js');
  expect(putDay).toHaveBeenCalledWith(1, { workout1: 1 });
});
