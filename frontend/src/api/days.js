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
