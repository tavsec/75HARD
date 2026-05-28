import { renderHook, act } from '@testing-library/react';
import { useResponsive } from './useResponsive.js';

test('returns isMobile=true when window width < 720', () => {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 });
  const { result } = renderHook(() => useResponsive());
  expect(result.current.isMobile).toBe(true);
});

test('returns isMobile=false when window width >= 720', () => {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1440 });
  const { result } = renderHook(() => useResponsive());
  expect(result.current.isMobile).toBe(false);
});

test('updates on resize', () => {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1440 });
  const { result } = renderHook(() => useResponsive());
  expect(result.current.isMobile).toBe(false);
  act(() => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 });
    window.dispatchEvent(new Event('resize'));
  });
  expect(result.current.isMobile).toBe(true);
});
