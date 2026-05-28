'use strict';

/**
 * Returns true if all 6 required tasks are completed for the day.
 */
function computeCompleted(day) {
  return Boolean(
    day.workout1 &&
    day.workout2 &&
    day.diet &&
    day.water_cups >= 16 &&
    day.reading &&
    day.photo_path
  );
}

/**
 * Returns the day number (1-indexed, capped at 75) for a given date string
 * relative to the attempt's start date.
 * Both startDate and today are 'YYYY-MM-DD' strings.
 */
function getDayNumber(startDate, today) {
  const start = new Date(startDate + 'T00:00:00Z');
  const current = new Date(today + 'T00:00:00Z');
  const diffMs = current - start;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return Math.min(diffDays + 1, 75);
}

/**
 * Returns the ISO date string (YYYY-MM-DD) for a given day number in an attempt.
 */
function computeDayDate(startDate, dayNumber) {
  const start = new Date(startDate + 'T00:00:00Z');
  start.setUTCDate(start.getUTCDate() + dayNumber - 1);
  return start.toISOString().slice(0, 10);
}

module.exports = { computeCompleted, getDayNumber, computeDayDate };
