import { createContext, useContext, useState, useEffect } from 'react';
import { getActive } from '../api/attempts.js';

const AttemptContext = createContext(null);

export function AttemptProvider({ children }) {
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getActive()
      .then(setAttempt)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <AttemptContext.Provider value={{ attempt, loading, setAttempt }}>
      {children}
    </AttemptContext.Provider>
  );
}

export function useAttempt() { return useContext(AttemptContext); }
