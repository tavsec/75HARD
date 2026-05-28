'use strict';

const { computeCompleted } = require('./dayUtils');

/**
 * Computes full stats for the given attemptId/userId.
 * Returns the object matching GET /api/stats response shape.
 */
function computeStats(db, attemptId, userId) {
  const days = db
    .prepare('SELECT * FROM days WHERE attempt_id = ? ORDER BY day_number ASC')
    .all(attemptId);

  const attempt = db.prepare('SELECT * FROM attempts WHERE id = ?').get(attemptId);
  const today = new Date().toISOString().slice(0, 10);
  const startDate = attempt.start_date;

  // Total past days = days elapsed including today (capped at 75)
  const startMs = new Date(startDate + 'T00:00:00Z').getTime();
  const todayMs = new Date(today + 'T00:00:00Z').getTime();
  const elapsed = Math.floor((todayMs - startMs) / (1000 * 60 * 60 * 24));
  const totalPastDays = Math.min(elapsed + 1, 75);

  // Build a map from day_number -> day
  const dayMap = {};
  for (const d of days) {
    dayMap[d.day_number] = d;
  }

  // Compute completed flags for all past days
  const completedFlags = [];
  for (let n = 1; n <= totalPastDays; n++) {
    const d = dayMap[n];
    completedFlags.push(d ? computeCompleted(d) : false);
  }

  const completedDays = completedFlags.filter(Boolean).length;
  const adherence_pct = totalPastDays > 0
    ? Math.round((completedDays / totalPastDays) * 1000) / 10
    : 0;

  // Current streak — count back from most recent day
  let current_streak = 0;
  for (let i = completedFlags.length - 1; i >= 0; i--) {
    if (completedFlags[i]) current_streak++;
    else break;
  }

  // Longest streak
  let longest_streak = 0;
  let run = 0;
  for (const c of completedFlags) {
    if (c) { run++; longest_streak = Math.max(longest_streak, run); }
    else run = 0;
  }

  // Total resets = closed attempts for this user
  const total_resets = db
    .prepare('SELECT COUNT(*) as cnt FROM attempts WHERE user_id = ? AND is_active = 0')
    .get(userId).cnt;

  // Aggregates
  const pages_read = days.reduce((s, d) => s + (d.pages_read || 0), 0);
  const totalCups = days.reduce((s, d) => s + (d.water_cups || 0), 0);
  const gallons_water = Math.round((totalCups / 16) * 100) / 100;
  const workout_sessions = days.reduce((s, d) => s + (d.workout1 || 0) + (d.workout2 || 0), 0);

  // water_by_day and pages_by_day — sparse: missing days = 0
  const water_by_day = [];
  const pages_by_day = [];
  for (let n = 1; n <= totalPastDays; n++) {
    const d = dayMap[n];
    water_by_day.push(d ? (d.water_cups || 0) : 0);
    pages_by_day.push(d ? (d.pages_read || 0) : 0);
  }

  // task_adherence — % of past days each task was completed
  function pct(count) {
    return totalPastDays > 0 ? Math.round((count / totalPastDays) * 1000) / 10 : 0;
  }
  let w1 = 0, w2 = 0, diet = 0, water = 0, reading = 0, photo = 0;
  for (let n = 1; n <= totalPastDays; n++) {
    const d = dayMap[n];
    if (!d) continue;
    if (d.workout1) w1++;
    if (d.workout2) w2++;
    if (d.diet) diet++;
    if ((d.water_cups || 0) >= 16) water++;
    if (d.reading) reading++;
    if (d.photo_path) photo++;
  }
  const task_adherence = {
    workout1: pct(w1),
    workout2: pct(w2),
    diet: pct(diet),
    water: pct(water),
    reading: pct(reading),
    photo: pct(photo),
  };

  // dow_pattern — per day-of-week rate (0=Mon...6=Sun)
  const DOW_COUNTS = Array.from({ length: 7 }, () => ({ workouts: 0, diet: 0, water: 0, reading: 0, total: 0 }));
  for (const d of days) {
    const dow = (new Date(d.date + 'T00:00:00Z').getUTCDay() + 6) % 7; // Mon=0
    DOW_COUNTS[dow].total++;
    DOW_COUNTS[dow].workouts += ((d.workout1 || 0) + (d.workout2 || 0)) / 2;
    if (d.diet) DOW_COUNTS[dow].diet++;
    if ((d.water_cups || 0) >= 16) DOW_COUNTS[dow].water++;
    if (d.reading) DOW_COUNTS[dow].reading++;
  }
  const dow_pattern = {
    workouts: DOW_COUNTS.map((c) => c.total > 0 ? Math.round((c.workouts / c.total) * 1000) / 10 : 0),
    diet:     DOW_COUNTS.map((c) => c.total > 0 ? Math.round((c.diet / c.total) * 1000) / 10 : 0),
    water:    DOW_COUNTS.map((c) => c.total > 0 ? Math.round((c.water / c.total) * 1000) / 10 : 0),
    reading:  DOW_COUNTS.map((c) => c.total > 0 ? Math.round((c.reading / c.total) * 1000) / 10 : 0),
  };

  // Records
  let most_pages = 0, most_pages_day = null;
  let most_water = 0, most_water_day = null;
  let earliest_photo = null, earliest_photo_day = null;

  for (const d of days) {
    if ((d.pages_read || 0) > most_pages) {
      most_pages = d.pages_read;
      most_pages_day = d.day_number;
    }
    if ((d.water_cups || 0) > most_water) {
      most_water = d.water_cups;
      most_water_day = d.day_number;
    }
    if (d.photo_uploaded_at) {
      if (!earliest_photo || d.photo_uploaded_at < earliest_photo) {
        earliest_photo = d.photo_uploaded_at;
        earliest_photo_day = d.day_number;
      }
    }
  }

  const records = {
    most_pages,
    most_pages_day,
    most_water,
    most_water_day,
    earliest_photo,
    earliest_photo_day,
  };

  return {
    adherence_pct,
    current_streak,
    longest_streak,
    total_resets,
    pages_read,
    gallons_water,
    workout_sessions,
    water_by_day,
    pages_by_day,
    task_adherence,
    dow_pattern,
    records,
  };
}

module.exports = { computeStats };
