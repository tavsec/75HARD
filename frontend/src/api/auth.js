import apiFetch from './client.js';
export const register = (data) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(data) });
export const login = (data) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(data) });
export const logout = (refreshToken) => apiFetch('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) });
export const refresh = (refreshToken) => apiFetch('/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken }) });
