import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { AttemptProvider } from '../context/AttemptContext';
import TodayScreen from './TodayScreen';

vi.mock('../api/days.js', () => ({
  getDay: vi.fn().mockResolvedValue({ day_number: 1, workout1: 0, workout2: 0, diet: 0, water_cups: 0, reading: 0, photo_path: null, notes: '', pages_read: 0, book: '', bonus_completions: [] }),
  putDay: vi.fn().mockResolvedValue({ day_number: 1, workout1: 1, workout2: 0, diet: 0, water_cups: 0, reading: 0, photo_path: null, notes: '', pages_read: 0, book: '', bonus_completions: [] }),
  getDays: vi.fn().mockResolvedValue([]),
  uploadPhoto: vi.fn(),
}));

vi.mock('../api/bonusTasks.js', () => ({
  getBonusTasks: vi.fn().mockResolvedValue([]),
  addBonusTask: vi.fn(),
  deleteBonusTask: vi.fn(),
  toggleCompletion: vi.fn(),
}));

vi.mock('../context/AttemptContext.jsx', () => ({
  useAttempt: () => ({ attempt: { id: 1, start_date: new Date().toISOString().slice(0, 10), is_active: 1 }, loading: false }),
  AttemptProvider: ({ children }) => children,
}));

beforeEach(() => {
  localStorage.setItem('75hard_user', JSON.stringify({ id: 1, email: 'a@b.com', username: 'alice', accent: '#22C55E' }));
  localStorage.setItem('75hard_access', 'fake-token');
});
afterEach(() => localStorage.clear());

function renderToday() {
  return render(
    <MemoryRouter initialEntries={['/today']}>
      <AuthProvider><TodayScreen /></AuthProvider>
    </MemoryRouter>
  );
}

test('renders all 6 required task labels', async () => {
  renderToday();
  await waitFor(() => expect(screen.getByText('Workout 1')).toBeInTheDocument());
  expect(screen.getByText('Workout 2')).toBeInTheDocument();
  expect(screen.getByText('Diet')).toBeInTheDocument();
  expect(screen.getByText('Water')).toBeInTheDocument();
  expect(screen.getByText('Reading')).toBeInTheDocument();
  expect(screen.getByText('Progress photo')).toBeInTheDocument();
});

test('calls putDay when binary task toggled', async () => {
  renderToday();
  await waitFor(() => screen.getByText('Workout 1'));
  const buttons = screen.getAllByRole('button');
  await userEvent.click(buttons[0]);
  const { putDay } = await import('../api/days.js');
  await waitFor(() => expect(putDay).toHaveBeenCalled());
});
