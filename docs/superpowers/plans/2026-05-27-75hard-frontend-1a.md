# 75HARD Frontend — Part 1a: Scaffolding, API & Auth

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scaffold Vite/React project, implement API client with JWT refresh, all API modules, AuthContext, AttemptContext, and Login/Register screens.

**Architecture:** Vite 5 + React 18. apiFetch reads tokens from localStorage, silently refreshes on 401. AuthContext holds user+tokens via useReducer. All tokens stored in localStorage under keys 75hard_user / 75hard_access / 75hard_refresh.

**Tech Stack:** React 18, Vite 5, React Router v6, Vitest + @testing-library/react + @testing-library/jest-dom

---

### Task 1: Project scaffolding

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/vite.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/globals.css`
- Create: `frontend/src/main.jsx`
- Create: `frontend/src/App.jsx` (placeholder)
- Create: `frontend/src/test-setup.js`

- [ ] **Step 1: Write `frontend/package.json`**

```json
{
  "name": "75hard-frontend",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "@testing-library/jest-dom": "^6.4.6",
    "@testing-library/react": "^14.3.1",
    "@testing-library/user-event": "^14.5.2",
    "jsdom": "^24.1.1",
    "vite": "^5.4.0",
    "vitest": "^1.6.0"
  }
}
```

- [ ] **Step 2: Write `frontend/vite.config.js`**

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:3000' } },
  test: { environment: 'jsdom', setupFiles: ['./src/test-setup.js'], globals: true },
});
```

- [ ] **Step 3: Write `frontend/index.html`**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>75HARD</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
```

- [ ] **Step 4: Write `frontend/src/globals.css`**

```css
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html, body { min-height: 100vh; background: #0a0a09; color: #f4f1ea; font-family: 'Inter Tight', system-ui, sans-serif; }
#root { min-height: 100vh; }
button { font-family: inherit; }
textarea, input { font-family: inherit; }
@keyframes pulse75 { 0%, 100% { opacity: 0.25; } 50% { opacity: 0.7; } }
```

- [ ] **Step 5: Write `frontend/src/main.jsx`**

```jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './globals.css';
import App from './App';
createRoot(document.getElementById('root')).render(
  <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>
);
```

- [ ] **Step 6: Write `frontend/src/App.jsx` (placeholder — will be replaced in Part 2)**

```jsx
export default function App() {
  return <div style={{ background: '#0a0a09', minHeight: '100vh' }} />;
}
```

- [ ] **Step 7: Write `frontend/src/test-setup.js`**

```js
import '@testing-library/jest-dom';
```

- [ ] **Step 8: Run install and verify builds**

```bash
cd frontend && npm install
npm run build
```

Expected: build succeeds with no errors, dist/ directory created.

- [ ] **Step 9: Commit**

```bash
git add frontend/
git commit -m "feat(frontend): scaffold Vite/React project"
```

---

### Task 2: API client

**Files:**
- Create: `frontend/src/api/client.js`
- Test: `frontend/src/api/client.test.js`

- [ ] **Step 1: Write the failing test `frontend/src/api/client.test.js`**

```js
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('apiFetch', () => {
  it('sends JSON content-type and Authorization header when token present', async () => {
    localStorage.setItem('75hard_access', 'my-token');
    mockFetch.mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({ data: 1 }) });
    const { default: apiFetch } = await import('./client.js?t=' + Date.now());
    await apiFetch('/test');
    expect(mockFetch).toHaveBeenCalledWith('/api/test', expect.objectContaining({
      headers: expect.objectContaining({ Authorization: 'Bearer my-token' }),
    }));
  });

  it('returns null for 204 responses', async () => {
    mockFetch.mockResolvedValueOnce({ status: 204, ok: true });
    const { default: apiFetch } = await import('./client.js?t=' + Date.now() + 1);
    const result = await apiFetch('/empty');
    expect(result).toBeNull();
  });

  it('throws with error message from response body on non-ok response', async () => {
    mockFetch.mockResolvedValueOnce({ status: 400, ok: false, json: async () => ({ error: 'Bad input' }) });
    const { default: apiFetch } = await import('./client.js?t=' + Date.now() + 2);
    await expect(apiFetch('/bad')).rejects.toThrow('Bad input');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- client`

Expected: FAIL — "Cannot find module './client.js'"

- [ ] **Step 3: Write `frontend/src/api/client.js`**

```js
let isRefreshing = false;
let refreshQueue = [];

async function apiFetch(path, options = {}) {
  const accessToken = localStorage.getItem('75hard_access');
  const headers = { ...options.headers };
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`;

  const res = await fetch(`/api${path}`, { ...options, headers });

  if (res.status === 401 && !options._retry) {
    const refreshToken = localStorage.getItem('75hard_refresh');
    if (!refreshToken) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
    if (isRefreshing) {
      return new Promise((resolve, reject) => refreshQueue.push({ resolve, reject }))
        .then(() => apiFetch(path, { ...options, _retry: true }));
    }
    isRefreshing = true;
    try {
      const rr = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!rr.ok) throw new Error('Refresh failed');
      const { accessToken: newAccess, refreshToken: newRefresh } = await rr.json();
      localStorage.setItem('75hard_access', newAccess);
      localStorage.setItem('75hard_refresh', newRefresh);
      refreshQueue.forEach(p => p.resolve());
      refreshQueue = [];
      return apiFetch(path, { ...options, _retry: true });
    } catch {
      refreshQueue.forEach(p => p.reject());
      refreshQueue = [];
      localStorage.clear();
      window.location.href = '/login';
      throw new Error('Session expired');
    } finally { isRefreshing = false; }
  }

  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed'), { status: res.status, data });
  return data;
}

export default apiFetch;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npm test -- client`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src/api/client.js frontend/src/api/client.test.js
git commit -m "feat(frontend): add API client with JWT refresh"
```

---

### Task 3: API modules

**Files:**
- Create: `frontend/src/api/auth.js`
- Create: `frontend/src/api/me.js`
- Create: `frontend/src/api/attempts.js`
- Create: `frontend/src/api/days.js`
- Create: `frontend/src/api/bonusTasks.js`
- Create: `frontend/src/api/stats.js`
- Test: `frontend/src/api/api.test.js`

- [ ] **Step 1: Write the failing test `frontend/src/api/api.test.js`**

```js
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('./client.js', () => ({ default: vi.fn().mockResolvedValue({ ok: true }) }));

describe('auth API', () => {
  it('login calls POST /auth/login', async () => {
    const { login } = await import('./auth.js');
    const apiFetch = (await import('./client.js')).default;
    await login({ email: 'a@b.com', password: 'pass' });
    expect(apiFetch).toHaveBeenCalledWith('/auth/login', expect.objectContaining({ method: 'POST' }));
  });
});

describe('days API', () => {
  it('putDay calls PUT /days/1', async () => {
    const { putDay } = await import('./days.js');
    const apiFetch = (await import('./client.js')).default;
    await putDay(1, { workout1: 1 });
    expect(apiFetch).toHaveBeenCalledWith('/days/1', expect.objectContaining({ method: 'PUT' }));
  });

  it('uploadPhoto calls POST with FormData', async () => {
    const { uploadPhoto } = await import('./days.js');
    const apiFetch = (await import('./client.js')).default;
    const file = new File([''], 'photo.jpg', { type: 'image/jpeg' });
    await uploadPhoto(1, file);
    expect(apiFetch).toHaveBeenCalledWith('/days/1/photo', expect.objectContaining({ method: 'POST' }));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- api.test`

Expected: FAIL — "Cannot find module './auth.js'"

- [ ] **Step 3: Write `frontend/src/api/auth.js`**

```js
import apiFetch from './client.js';
export const register = (data) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(data) });
export const login = (data) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(data) });
export const logout = (refreshToken) => apiFetch('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) });
export const refresh = (refreshToken) => apiFetch('/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken }) });
```

- [ ] **Step 4: Write `frontend/src/api/me.js`**

```js
import apiFetch from './client.js';
export const getMe = () => apiFetch('/me');
export const updateMe = (data) => apiFetch('/me', { method: 'PATCH', body: JSON.stringify(data) });
```

- [ ] **Step 5: Write `frontend/src/api/attempts.js`**

```js
import apiFetch from './client.js';
export const getAttempts = () => apiFetch('/attempts');
export const getActive = () => apiFetch('/attempts/active');
export const startNew = () => apiFetch('/attempts', { method: 'POST', body: JSON.stringify({}) });
```

- [ ] **Step 6: Write `frontend/src/api/days.js`**

```js
import apiFetch from './client.js';
export const getDays = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return apiFetch(`/days${qs ? '?' + qs : ''}`);
};
export const getDay = (n, params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return apiFetch(`/days/${n}${qs ? '?' + qs : ''}`);
};
export const putDay = (n, body) => apiFetch(`/days/${n}`, { method: 'PUT', body: JSON.stringify(body) });
export const uploadPhoto = (n, file) => {
  const fd = new FormData();
  fd.append('photo', file);
  return apiFetch(`/days/${n}/photo`, { method: 'POST', body: fd });
};
```

- [ ] **Step 7: Write `frontend/src/api/bonusTasks.js`**

```js
import apiFetch from './client.js';
export const getBonusTasks = () => apiFetch('/bonus-tasks');
export const addBonusTask = (label) => apiFetch('/bonus-tasks', { method: 'POST', body: JSON.stringify({ label }) });
export const updateBonusTask = (id, data) => apiFetch(`/bonus-tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const deleteBonusTask = (id) => apiFetch(`/bonus-tasks/${id}`, { method: 'DELETE' });
export const toggleCompletion = (dayN, taskId, done) =>
  apiFetch(`/days/${dayN}/bonus/${taskId}`, { method: 'PUT', body: JSON.stringify({ done }) });
```

- [ ] **Step 8: Write `frontend/src/api/stats.js`**

```js
import apiFetch from './client.js';
export const getStats = () => apiFetch('/stats');
```

- [ ] **Step 9: Run test to verify it passes**

Run: `cd frontend && npm test -- api.test`

Expected: PASS

- [ ] **Step 10: Commit**

```bash
git add frontend/src/api/
git commit -m "feat(frontend): add API modules"
```

---

### Task 4: AuthContext + AttemptContext

**Files:**
- Create: `frontend/src/context/AuthContext.jsx`
- Create: `frontend/src/context/AttemptContext.jsx`
- Create: `frontend/src/hooks/useAuth.js`
- Create: `frontend/src/hooks/useActiveAttempt.js`
- Test: `frontend/src/context/AuthContext.test.jsx`

- [ ] **Step 1: Write the failing test `frontend/src/context/AuthContext.test.jsx`**

```jsx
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- AuthContext`

Expected: FAIL — "Cannot find module './AuthContext'"

- [ ] **Step 3: Write `frontend/src/context/AuthContext.jsx`**

```jsx
import { createContext, useContext, useReducer, useCallback } from 'react';

const AuthContext = createContext(null);

const initialState = {
  user: JSON.parse(localStorage.getItem('75hard_user') || 'null'),
  accessToken: localStorage.getItem('75hard_access') || null,
  refreshToken: localStorage.getItem('75hard_refresh') || null,
};

function reducer(state, action) {
  switch (action.type) {
    case 'LOGIN':
      localStorage.setItem('75hard_user', JSON.stringify(action.user));
      localStorage.setItem('75hard_access', action.accessToken);
      localStorage.setItem('75hard_refresh', action.refreshToken);
      return { user: action.user, accessToken: action.accessToken, refreshToken: action.refreshToken };
    case 'LOGOUT':
      localStorage.removeItem('75hard_user');
      localStorage.removeItem('75hard_access');
      localStorage.removeItem('75hard_refresh');
      return { user: null, accessToken: null, refreshToken: null };
    case 'SET_TOKENS':
      localStorage.setItem('75hard_access', action.accessToken);
      localStorage.setItem('75hard_refresh', action.refreshToken);
      return { ...state, accessToken: action.accessToken, refreshToken: action.refreshToken };
    case 'UPDATE_USER': {
      const updated = { ...state.user, ...action.updates };
      localStorage.setItem('75hard_user', JSON.stringify(updated));
      return { ...state, user: updated };
    }
    default: return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const login = useCallback((user, accessToken, refreshToken) =>
    dispatch({ type: 'LOGIN', user, accessToken, refreshToken }), []);
  const logout = useCallback(() => dispatch({ type: 'LOGOUT' }), []);
  const setTokens = useCallback((accessToken, refreshToken) =>
    dispatch({ type: 'SET_TOKENS', accessToken, refreshToken }), []);
  const updateUser = useCallback((updates) =>
    dispatch({ type: 'UPDATE_USER', updates }), []);
  return (
    <AuthContext.Provider value={{ ...state, login, logout, setTokens, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }
```

- [ ] **Step 4: Write `frontend/src/context/AttemptContext.jsx`**

```jsx
import { createContext, useContext, useState, useEffect } from 'react';
import { getActive } from '../api/attempts.js';

const AttemptContext = createContext(null);

export function AttemptProvider({ children }) {
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getActive()
      .then(setAttempt)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <AttemptContext.Provider value={{ attempt, loading, setAttempt }}>
      {children}
    </AttemptContext.Provider>
  );
}

export function useAttempt() { return useContext(AttemptContext); }
```

- [ ] **Step 5: Write `frontend/src/hooks/useAuth.js`**

```js
export { useAuth } from '../context/AuthContext.jsx';
```

- [ ] **Step 6: Write `frontend/src/hooks/useActiveAttempt.js`**

```js
export { useAttempt } from '../context/AttemptContext.jsx';
```

- [ ] **Step 7: Run test to verify it passes**

Run: `cd frontend && npm test -- AuthContext`

Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add frontend/src/context/ frontend/src/hooks/
git commit -m "feat(frontend): add AuthContext and AttemptContext"
```

---

### Task 5: LoginScreen + RegisterScreen

**Files:**
- Create: `frontend/src/screens/LoginScreen.jsx`
- Create: `frontend/src/screens/RegisterScreen.jsx`
- Test: `frontend/src/screens/LoginScreen.test.jsx`
- Test: `frontend/src/screens/RegisterScreen.test.jsx`

- [ ] **Step 1: Write `frontend/src/screens/LoginScreen.test.jsx`**

```jsx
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- LoginScreen`

Expected: FAIL — "Cannot find module './LoginScreen'"

- [ ] **Step 3: Write `frontend/src/screens/LoginScreen.jsx`**

```jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { login } from '../api/auth.js';
import { useAuth } from '../hooks/useAuth.js';

export default function LoginScreen() {
  const navigate = useNavigate();
  const { login: authLogin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { user, accessToken, refreshToken } = await login({ email, password });
      authLogin(user, accessToken, refreshToken);
      navigate('/today', { replace: true });
    } catch (err) {
      setError(err.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%', padding: '12px 16px', background: '#0d0d0c',
    border: '1px solid #1a1a18', color: '#f4f1ea', fontSize: 15, outline: 'none',
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a09', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 48 }}>
          <div style={{ width: 32, height: 32, background: '#22C55E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 13, fontWeight: 700, color: '#0a0a09' }}>75</div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 14, letterSpacing: '0.16em', color: '#f4f1ea' }}>HARD</div>
        </div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 12 }}>Welcome back</div>
        <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: '-0.04em', color: '#f4f1ea', marginBottom: 40 }}>Sign in</div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <label htmlFor="email" style={{ display: 'block', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.12em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 8 }}>Email</label>
            <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#22C55E'}
              onBlur={e => e.target.style.borderColor = '#1a1a18'} />
          </div>
          <div>
            <label htmlFor="password" style={{ display: 'block', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.12em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 8 }}>Password</label>
            <input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#22C55E'}
              onBlur={e => e.target.style.borderColor = '#1a1a18'} />
          </div>
          {error && <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#d97757', letterSpacing: '0.06em' }}>{error}</div>}
          <button type="submit" disabled={loading} style={{ padding: '14px', background: '#22C55E', color: '#0a0a09', border: 'none', fontFamily: "'JetBrains Mono', monospace", fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 700, cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <div style={{ marginTop: 24, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', letterSpacing: '0.06em' }}>
          No account? <Link to="/register" style={{ color: '#22C55E', textDecoration: 'none' }}>Register</Link>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Write `frontend/src/screens/RegisterScreen.test.jsx`**

```jsx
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
```

- [ ] **Step 5: Run test to verify it fails**

Run: `cd frontend && npm test -- RegisterScreen`

Expected: FAIL — "Cannot find module './RegisterScreen'"

- [ ] **Step 6: Write `frontend/src/screens/RegisterScreen.jsx`**

```jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register } from '../api/auth.js';
import { useAuth } from '../hooks/useAuth.js';

export default function RegisterScreen() {
  const navigate = useNavigate();
  const { login: authLogin } = useAuth();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { user, accessToken, refreshToken } = await register({ email, username, password });
      authLogin(user, accessToken, refreshToken);
      navigate('/today', { replace: true });
    } catch (err) {
      setError(err.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%', padding: '12px 16px', background: '#0d0d0c',
    border: '1px solid #1a1a18', color: '#f4f1ea', fontSize: 15, outline: 'none',
  };
  const labelStyle = {
    display: 'block', fontFamily: "'JetBrains Mono', monospace", fontSize: 11,
    letterSpacing: '0.12em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 8,
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a09', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 48 }}>
          <div style={{ width: 32, height: 32, background: '#22C55E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 13, fontWeight: 700, color: '#0a0a09' }}>75</div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 14, letterSpacing: '0.16em', color: '#f4f1ea' }}>HARD</div>
        </div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 12 }}>Start your challenge</div>
        <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: '-0.04em', color: '#f4f1ea', marginBottom: 40 }}>Register</div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <label htmlFor="reg-email" style={labelStyle}>Email</label>
            <input id="reg-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#22C55E'} onBlur={e => e.target.style.borderColor = '#1a1a18'} />
          </div>
          <div>
            <label htmlFor="reg-username" style={labelStyle}>Username</label>
            <input id="reg-username" type="text" value={username} onChange={e => setUsername(e.target.value)} required style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#22C55E'} onBlur={e => e.target.style.borderColor = '#1a1a18'} />
          </div>
          <div>
            <label htmlFor="reg-password" style={labelStyle}>Password</label>
            <input id="reg-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#22C55E'} onBlur={e => e.target.style.borderColor = '#1a1a18'} />
          </div>
          {error && <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#d97757', letterSpacing: '0.06em' }}>{error}</div>}
          <button type="submit" disabled={loading} style={{ padding: '14px', background: '#22C55E', color: '#0a0a09', border: 'none', fontFamily: "'JetBrains Mono', monospace", fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 700, cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <div style={{ marginTop: 24, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', letterSpacing: '0.06em' }}>
          Have an account? <Link to="/login" style={{ color: '#22C55E', textDecoration: 'none' }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Run tests to verify both pass**

Run: `cd frontend && npm test -- LoginScreen RegisterScreen`

Expected: PASS both

- [ ] **Step 8: Commit**

```bash
git add frontend/src/screens/LoginScreen.jsx frontend/src/screens/LoginScreen.test.jsx
git add frontend/src/screens/RegisterScreen.jsx frontend/src/screens/RegisterScreen.test.jsx
git commit -m "feat(frontend): add LoginScreen and RegisterScreen"
```
