import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import RequireAuth from './RequireAuth';

function renderWithAuth(isLoggedIn) {
  if (isLoggedIn) {
    localStorage.setItem('75hard_user', JSON.stringify({ id: 1, email: 'a@b.com', username: 'alice', accent: '#22C55E' }));
  } else {
    localStorage.clear();
  }
  return render(
    <MemoryRouter initialEntries={['/today']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/" element={<RequireAuth />}>
            <Route path="today" element={<div>Today Page</div>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

afterEach(() => localStorage.clear());

test('renders outlet when authenticated', () => {
  renderWithAuth(true);
  expect(screen.getByText('Today Page')).toBeInTheDocument();
});

test('redirects to /login when unauthenticated', () => {
  renderWithAuth(false);
  expect(screen.getByText('Login Page')).toBeInTheDocument();
});
