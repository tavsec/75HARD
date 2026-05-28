import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import GridScreen from './GridScreen';

vi.mock('../api/days.js', () => ({
  getDays: vi.fn().mockResolvedValue([
    { day_number: 1, workout1: 1, workout2: 1, diet: 1, water_cups: 16, reading: 1, photo_path: 'x', notes: 'Great day', pages_read: 12, book: 'Deep Work', bonus_completions: [] },
  ]),
}));

vi.mock('../context/AttemptContext.jsx', () => ({
  useAttempt: () => ({ attempt: { id: 1, start_date: '2026-04-26', is_active: 1 }, loading: false }),
  AttemptProvider: ({ children }) => children,
}));

beforeEach(() => {
  localStorage.setItem('75hard_user', JSON.stringify({ id: 1, email: 'a@b.com', username: 'alice', accent: '#22C55E' }));
});
afterEach(() => localStorage.clear());

function renderGrid() {
  return render(<MemoryRouter><AuthProvider><GridScreen /></AuthProvider></MemoryRouter>);
}

test('renders The Grid heading', async () => {
  renderGrid();
  await waitFor(() => expect(screen.getByText('The Grid')).toBeInTheDocument());
});

test('renders 75 grid cells', async () => {
  renderGrid();
  await waitFor(() => screen.getByText('The Grid'));
  const cells = screen.getAllByRole('button').filter(b => /^\d+$/.test(b.textContent?.trim() || ''));
  expect(cells.length).toBeGreaterThanOrEqual(75);
});
