import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import RegisterScreen from './RegisterScreen';

vi.mock('../api/auth.js', () => ({
  register: vi.fn().mockResolvedValue({
    user: { id: 1, email: 'a@b.com', username: 'alice', accent: '#22C55E' },
    accessToken: 'eytest', refreshToken: 'rttest',
  }),
}));

beforeEach(() => localStorage.clear());

function renderRegister() {
  return render(<MemoryRouter><AuthProvider><RegisterScreen /></AuthProvider></MemoryRouter>);
}

test('renders email, username and password fields', () => {
  renderRegister();
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
});

test('calls register API on submit', async () => {
  renderRegister();
  await userEvent.type(screen.getByLabelText(/email/i), 'a@b.com');
  await userEvent.type(screen.getByLabelText(/username/i), 'alice');
  await userEvent.type(screen.getByLabelText(/password/i), 'pass123');
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));
  const { register } = await import('../api/auth.js');
  expect(register).toHaveBeenCalledWith({ email: 'a@b.com', username: 'alice', password: 'pass123' });
});
