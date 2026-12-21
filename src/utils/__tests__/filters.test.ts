import { describe, it, expect } from 'vitest';
import { buildAdjustmentsCssFilter, buildCompositeCssFilter, FILTERS } from '../filters';

describe('filters', () => {
  it('returns none when adjustments are neutral or absent', () => {
    expect(buildAdjustmentsCssFilter()).toBe('none');
    expect(
      buildAdjustmentsCssFilter({ brightness: 0, contrast: 0, saturation: 0, warmth: 0 })
    ).toBe('none');
  });

  it('builds positive and negative warmth adjustments cleanly', () => {
    const warm = buildAdjustmentsCssFilter({ brightness: 10, contrast: 0, saturation: 0, warmth: 50 });
    expect(warm).toContain('brightness(1.10)');
    expect(warm).toContain('sepia(');

    const cool = buildAdjustmentsCssFilter({ brightness: 0, contrast: 0, saturation: 0, warmth: -40 });
    expect(cool).toContain('hue-rotate(-10.0deg)');
  });

  it('omits preset filter when intensity is 0', () => {
    expect(buildCompositeCssFilter('bw', undefined, 0)).toBe('none');
    expect(buildCompositeCssFilter('bw', undefined, 100)).toBe(FILTERS.bw.cssFilter);
  });

  it('combines preset filter with adjustments', () => {
    const combined = buildCompositeCssFilter(
      'warm',
      { brightness: 20, contrast: -10, saturation: 0, warmth: 0 },
      100
    );
    expect(combined).toContain(FILTERS.warm.cssFilter);
    expect(combined).toContain('brightness(1.20)');
    expect(combined).toContain('contrast(0.90)');
  });
});
