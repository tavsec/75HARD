import { createContext, useContext, useReducer, useCallback } from 'react';

const AuthContext = createContext(null);

function getInitialState() {
  return {
    user: JSON.parse(localStorage.getItem('75hard_user') || 'null'),
    accessToken: localStorage.getItem('75hard_access') || null,
    refreshToken: localStorage.getItem('75hard_refresh') || null,
  };
}

function reducer(state, action) {
  switch (action.type) {
    case 'LOGIN':
      localStorage.setItem('75hard_user', JSON.stringify(action.user));
      localStorage.setItem('75hard_access', action.accessToken);
      localStorage.setItem('75hard_refresh', action.refreshToken);
      return { user: action.user, accessToken: action.accessToken, refreshToken: action.refreshToken };
    case 'LOGOUT':
      localStorage.removeItem('75hard_user');
      localStorage.removeItem('75hard_access');
      localStorage.removeItem('75hard_refresh');
      return { user: null, accessToken: null, refreshToken: null };
    case 'SET_TOKENS':
      localStorage.setItem('75hard_access', action.accessToken);
      localStorage.setItem('75hard_refresh', action.refreshToken);
      return { ...state, accessToken: action.accessToken, refreshToken: action.refreshToken };
    case 'UPDATE_USER': {
      const updated = { ...state.user, ...action.updates };
      localStorage.setItem('75hard_user', JSON.stringify(updated));
      return { ...state, user: updated };
    }
    default: return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, getInitialState);
  const login = useCallback((user, accessToken, refreshToken) =>
    dispatch({ type: 'LOGIN', user, accessToken, refreshToken }), []);
  const logout = useCallback(() => dispatch({ type: 'LOGOUT' }), []);
  const setTokens = useCallback((accessToken, refreshToken) =>
    dispatch({ type: 'SET_TOKENS', accessToken, refreshToken }), []);
  const updateUser = useCallback((updates) =>
    dispatch({ type: 'UPDATE_USER', updates }), []);
  return (
    <AuthContext.Provider value={{ ...state, login, logout, setTokens, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }
