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
