import { describe, it, expect } from 'vitest';
import { isHolidaySeason } from '../season';

describe('isHolidaySeason', () => {
  it('returns false on November 30', () => {
    expect(isHolidaySeason(new Date(2026, 10, 30))).toBe(false);
  });

  it('returns true on December 1', () => {
    expect(isHolidaySeason(new Date(2026, 11, 1))).toBe(true);
  });

  it('returns true on Christmas Day and New Year Eve', () => {
    expect(isHolidaySeason(new Date(2026, 11, 25))).toBe(true);
    expect(isHolidaySeason(new Date(2026, 11, 31))).toBe(true);
  });

  it('returns true from January 1 through January 7', () => {
    expect(isHolidaySeason(new Date(2027, 0, 1))).toBe(true);
    expect(isHolidaySeason(new Date(2027, 0, 7))).toBe(true);
  });

  it('returns false starting January 8 and in mid-year', () => {
    expect(isHolidaySeason(new Date(2027, 0, 8))).toBe(false);
    expect(isHolidaySeason(new Date(2026, 6, 4))).toBe(false);
  });
});
