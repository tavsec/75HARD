import { renderHook, act } from '@testing-library/react';
import { useOnline } from './useOnline';

beforeEach(() => {
  Object.defineProperty(navigator, 'onLine', { value: true, writable: true, configurable: true });
});

it('returns true when navigator.onLine is true', () => {
  const { result } = renderHook(() => useOnline());
  expect(result.current).toBe(true);
});

it('returns false when navigator.onLine is false', () => {
  Object.defineProperty(navigator, 'onLine', { value: false, writable: true, configurable: true });
  const { result } = renderHook(() => useOnline());
  expect(result.current).toBe(false);
});

it('updates to false when offline event fires', () => {
  const { result } = renderHook(() => useOnline());
  act(() => window.dispatchEvent(new Event('offline')));
  expect(result.current).toBe(false);
});

it('updates to true when online event fires', () => {
  Object.defineProperty(navigator, 'onLine', { value: false, writable: true, configurable: true });
  const { result } = renderHook(() => useOnline());
  act(() => window.dispatchEvent(new Event('online')));
  expect(result.current).toBe(true);
});

it('removes event listeners on unmount', () => {
  const removeSpy = vi.spyOn(window, 'removeEventListener');
  const { unmount } = renderHook(() => useOnline());
  unmount();
  expect(removeSpy).toHaveBeenCalledWith('online', expect.any(Function));
  expect(removeSpy).toHaveBeenCalledWith('offline', expect.any(Function));
});
