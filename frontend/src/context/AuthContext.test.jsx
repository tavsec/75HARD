import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from './AuthContext';

beforeEach(() => localStorage.clear());

function TestComponent() {
  const { user, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="user">{user ? user.email : 'none'}</span>
      <button onClick={() => login({ id:1, email:'a@b.com', username:'alice', accent:'#22C55E' }, 'acc', 'ref')}>login</button>
      <button onClick={logout}>logout</button>
    </div>
  );
}

test('starts with no user', () => {
  render(<AuthProvider><TestComponent /></AuthProvider>);
  expect(screen.getByTestId('user').textContent).toBe('none');
});

test('login sets user and tokens in localStorage', async () => {
  render(<AuthProvider><TestComponent /></AuthProvider>);
  await userEvent.click(screen.getByText('login'));
  expect(screen.getByTestId('user').textContent).toBe('a@b.com');
  expect(localStorage.getItem('75hard_access')).toBe('acc');
  expect(localStorage.getItem('75hard_refresh')).toBe('ref');
});

test('logout clears user and localStorage', async () => {
  render(<AuthProvider><TestComponent /></AuthProvider>);
  await userEvent.click(screen.getByText('login'));
  await userEvent.click(screen.getByText('logout'));
  expect(screen.getByTestId('user').textContent).toBe('none');
  expect(localStorage.getItem('75hard_access')).toBeNull();
});
