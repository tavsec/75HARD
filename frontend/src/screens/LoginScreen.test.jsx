import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import LoginScreen from './LoginScreen';

vi.mock('../api/auth.js', () => ({
  login: vi.fn().mockResolvedValue({
    user: { id: 1, email: 'a@b.com', username: 'alice', accent: '#22C55E' },
    accessToken: 'eytest', refreshToken: 'rttest',
  }),
}));

beforeEach(() => localStorage.clear());

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider><LoginScreen /></AuthProvider>
    </MemoryRouter>
  );
}

test('renders email and password fields', () => {
  renderLogin();
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
});

test('renders sign in button', () => {
  renderLogin();
  expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
});

test('calls login API on submit', async () => {
  renderLogin();
  await userEvent.type(screen.getByLabelText(/email/i), 'a@b.com');
  await userEvent.type(screen.getByLabelText(/password/i), 'pass123');
  await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
  const { login } = await import('../api/auth.js');
  expect(login).toHaveBeenCalledWith({ email: 'a@b.com', password: 'pass123' });
});
