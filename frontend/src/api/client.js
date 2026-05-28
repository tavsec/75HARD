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
    if (!refreshToken) {
      if (window.location.pathname !== '/login') window.location.href = '/login';
      throw new Error('Unauthenticated');
    }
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
      if (window.location.pathname !== '/login') window.location.href = '/login';
      throw new Error('Session expired');
    } finally { isRefreshing = false; }
  }

  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed'), { status: res.status, data });
  return data;
}

export default apiFetch;
