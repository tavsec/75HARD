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
