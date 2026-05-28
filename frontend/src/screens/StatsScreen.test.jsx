import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import StatsScreen from './StatsScreen';

vi.mock('../hooks/useStats', () => ({
  default: () => ({
    loading: false,
    stats: {
      adherence_pct: 98, current_streak: 31, total_resets: 0,
      pages_read: 514, gallons_water: 29.1, workout_sessions: 62,
      water_by_day: Array.from({ length: 31 }, (_, i) => 14 + (i % 3)),
      pages_by_day: Array.from({ length: 31 }, () => 16),
      task_adherence: { workout1: 1.0, workout2: 1.0, diet: 1.0, water: 0.94, reading: 1.0, photo: 1.0 },
      dow_pattern: {},
      records: { most_pages: 28, most_pages_day: 10, most_water: 18, most_water_day: 25, earliest_photo: '05:42', earliest_photo_day: 17 },
    },
    error: null,
  }),
}));

test('renders Stats heading', () => {
  render(<MemoryRouter><StatsScreen /></MemoryRouter>);
  expect(screen.getByText('Stats')).toBeInTheDocument();
});

test('renders KPI values', () => {
  render(<MemoryRouter><StatsScreen /></MemoryRouter>);
  expect(screen.getByText('98')).toBeInTheDocument();
  expect(screen.getByText('31')).toBeInTheDocument();
  expect(screen.getByText('514')).toBeInTheDocument();
});

test('renders Personal records section', () => {
  render(<MemoryRouter><StatsScreen /></MemoryRouter>);
  expect(screen.getByText(/personal records/i)).toBeInTheDocument();
});
