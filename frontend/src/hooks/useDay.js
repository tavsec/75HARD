import { useState, useCallback } from 'react';
import { getDay, putDay, uploadPhoto as apiUploadPhoto } from '../api/days.js';
import { toggleCompletion } from '../api/bonusTasks.js';

export function useDay(dayNumber, attemptId) {
  const [day, setDay] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!dayNumber) return;
    setLoading(true);
    try {
      const params = attemptId ? { attempt_id: attemptId } : {};
      const d = await getDay(dayNumber, params);
      setDay(d);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [dayNumber, attemptId]);

  const updateDay = useCallback(async (fields) => {
    setDay(prev => prev ? { ...prev, ...fields } : fields);
    try {
      const updated = await putDay(dayNumber, fields);
      setDay(updated);
    } catch (e) {
      setError(e);
      load();
    }
  }, [dayNumber, load]);

  const uploadDayPhoto = useCallback(async (file) => {
    try {
      const { photo_url } = await apiUploadPhoto(dayNumber, file);
      setDay(prev => prev ? { ...prev, photo_path: photo_url, photo_url } : null);
    } catch (e) {
      setError(e);
    }
  }, [dayNumber]);

  const toggleBonus = useCallback(async (bonusTaskId, done) => {
    setDay(prev => {
      if (!prev) return prev;
      const completions = [...(prev.bonus_completions || [])];
      const idx = completions.findIndex(c => c.bonus_task_id === bonusTaskId);
      if (idx >= 0) {
        completions[idx] = { ...completions[idx], done: done ? 1 : 0 };
      } else {
        completions.push({ bonus_task_id: bonusTaskId, done: done ? 1 : 0 });
      }
      return { ...prev, bonus_completions: completions };
    });
    try {
      await toggleCompletion(dayNumber, bonusTaskId, done);
    } catch (e) {
      setError(e);
      load();
    }
  }, [dayNumber, load]);

  return { day, loading, error, load, updateDay, uploadDayPhoto, toggleBonus };
}
