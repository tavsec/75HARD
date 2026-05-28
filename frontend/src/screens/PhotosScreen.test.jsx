import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import PhotosScreen from './PhotosScreen';

vi.mock('../api/client', () => ({ default: vi.fn() }));
vi.mock('../hooks/useActiveAttempt', () => ({
  default: () => ({ attempt: { id: 1, start_date: '2026-05-01', user_id: 1, is_active: 1 }, loading: false }),
}));

import apiFetch from '../api/client';

test('renders Photos heading', async () => {
  apiFetch.mockResolvedValue([]);
  render(<MemoryRouter><PhotosScreen /></MemoryRouter>);
  await waitFor(() => expect(screen.getByText('Photos')).toBeInTheDocument());
});

test('renders captured count pill', async () => {
  const days = [
    { day_number: 1, photo_path: '1/1/day_1.jpg', date: '2026-05-01' },
    { day_number: 2, photo_path: '1/1/day_2.jpg', date: '2026-05-02' },
  ];
  apiFetch.mockResolvedValue(days);
  render(<MemoryRouter><PhotosScreen /></MemoryRouter>);
  await waitFor(() => expect(screen.getByText(/captured/i)).toBeInTheDocument());
});
