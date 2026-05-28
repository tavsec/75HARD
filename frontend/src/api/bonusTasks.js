import apiFetch from './client.js';
export const getBonusTasks = () => apiFetch('/bonus-tasks');
export const addBonusTask = (label) => apiFetch('/bonus-tasks', { method: 'POST', body: JSON.stringify({ label }) });
export const updateBonusTask = (id, data) => apiFetch(`/bonus-tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const deleteBonusTask = (id) => apiFetch(`/bonus-tasks/${id}`, { method: 'DELETE' });
export const toggleCompletion = (dayN, taskId, done) =>
  apiFetch(`/days/${dayN}/bonus/${taskId}`, { method: 'PUT', body: JSON.stringify({ done }) });
