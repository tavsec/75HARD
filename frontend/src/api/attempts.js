import apiFetch from './client.js';
export const getAttempts = () => apiFetch('/attempts');
export const getActive = () => apiFetch('/attempts/active');
export const startNew = () => apiFetch('/attempts', { method: 'POST', body: JSON.stringify({}) });
