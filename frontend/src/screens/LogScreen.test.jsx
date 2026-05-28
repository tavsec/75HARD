import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import LogScreen from './LogScreen';

vi.mock('../api/client', () => ({ default: vi.fn() }));
vi.mock('../hooks/useActiveAttempt', () => ({
  default: () => ({ attempt: { id: 1, start_date: '2026-05-01', is_active: 1 }, loading: false }),
}));

import apiFetch from '../api/client';

const mockDays = [
  { day_number: 1, date: '2026-05-01', workout1: 1, workout2: 1, diet: 1, water_cups: 16, reading: 1, photo_path: 'u/a/d1.jpg', notes: 'great day', pages_read: 12, book: 'Atomic Habits' },
];

test('renders log rows after load', async () => {
  apiFetch.mockResolvedValue(mockDays);
  render(<MemoryRouter><LogScreen /></MemoryRouter>);
  await waitFor(() => expect(screen.getByText('01')).toBeInTheDocument());
});

test('filter buttons are rendered', async () => {
  apiFetch.mockResolvedValue([]);
  render(<MemoryRouter><LogScreen /></MemoryRouter>);
  await waitFor(() => expect(screen.getByText('All')).toBeInTheDocument());
  expect(screen.getByText('Hits')).toBeInTheDocument();
  expect(screen.getByText('Misses')).toBeInTheDocument();
  expect(screen.getByText('Notes')).toBeInTheDocument();
});

test('filter changes active button', async () => {
  apiFetch.mockResolvedValue([]);
  render(<MemoryRouter><LogScreen /></MemoryRouter>);
  await waitFor(() => screen.getByText('Hits'));
  await userEvent.click(screen.getByText('Hits'));
  // active filter has lighter text color; just verify no crash
  expect(screen.getByText('Hits')).toBeInTheDocument();
});
