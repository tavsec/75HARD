import apiFetch from './client.js';
export const getMe = () => apiFetch('/me');
export const updateMe = (data) => apiFetch('/me', { method: 'PATCH', body: JSON.stringify(data) });
