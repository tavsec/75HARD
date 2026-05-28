import '@testing-library/jest-dom';

// Ensure localStorage is fully functional in jsdom environment
// (Node 25+ exposes a partial localStorage global that jsdom may not fully override)
if (typeof localStorage === 'undefined' || typeof localStorage.clear !== 'function') {
  const store = {};
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k) => store[k] ?? null,
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
      clear: () => { Object.keys(store).forEach(k => delete store[k]); },
      key: (i) => Object.keys(store)[i] ?? null,
      get length() { return Object.keys(store).length; },
    },
    writable: true,
    configurable: true,
  });
}
