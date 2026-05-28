'use strict';

const { computeCompleted, getDayNumber, computeDayDate } = require('../src/lib/dayUtils');

describe('computeCompleted', () => {
  it('returns true when all 6 fields are truthy', () => {
    const day = {
      workout1: 1,
      workout2: 1,
      diet: 1,
      water_cups: 16,
      reading: 1,
      photo_path: 'user/1/day_1.jpg',
    };
    expect(computeCompleted(day)).toBe(true);
  });

  it('returns false when workout1 is 0', () => {
    expect(computeCompleted({ workout1: 0, workout2: 1, diet: 1, water_cups: 16, reading: 1, photo_path: 'x' })).toBe(false);
  });

  it('returns false when water_cups < 16', () => {
    expect(computeCompleted({ workout1: 1, workout2: 1, diet: 1, water_cups: 15, reading: 1, photo_path: 'x' })).toBe(false);
  });

  it('returns false when photo_path is null', () => {
    expect(computeCompleted({ workout1: 1, workout2: 1, diet: 1, water_cups: 16, reading: 1, photo_path: null })).toBe(false);
  });

  it('returns true when water_cups > 16 (overachieve)', () => {
    expect(computeCompleted({ workout1: 1, workout2: 1, diet: 1, water_cups: 20, reading: 1, photo_path: 'x' })).toBe(true);
  });
});

describe('getDayNumber', () => {
  it('returns 1 on start date', () => {
    const today = '2026-01-01';
    expect(getDayNumber('2026-01-01', today)).toBe(1);
  });

  it('returns 2 on second day', () => {
    expect(getDayNumber('2026-01-01', '2026-01-02')).toBe(2);
  });

  it('caps at 75', () => {
    expect(getDayNumber('2026-01-01', '2026-04-20')).toBe(75);
  });
});

describe('computeDayDate', () => {
  it('returns the start date for day 1', () => {
    expect(computeDayDate('2026-01-01', 1)).toBe('2026-01-01');
  });

  it('returns correct date for day 10', () => {
    expect(computeDayDate('2026-01-01', 10)).toBe('2026-01-10');
  });

  it('returns correct date for day 75', () => {
    expect(computeDayDate('2026-01-01', 75)).toBe('2026-03-16');
  });
});
