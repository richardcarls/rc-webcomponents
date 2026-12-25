/** The gauge region a `<meter>` value falls in, relative to its `optimum`. */
export type RCMeterRegion = 'optimum' | 'suboptimal' | 'poor';

/** Boundaries of a `<meter>`, as its attributes or IDL properties give them. */
export interface RCMeterBounds {
  value: number;
  min?: number;
  max?: number;
  low?: number;
  high?: number;
  optimum?: number;
}

const finite = (value: number | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/**
 * Returns the gauge region of a meter value, following the HTML `<meter>`
 * boundary rules: `max` is at least `min`, `low` and `optimum` clamp to the
 * range, and `high` clamps between `low` and `max`.
 *
 * - When `optimum` lies below `low`, values up to `low` are optimum, values up
 *   to `high` are suboptimal, and higher values are poor.
 * - When `optimum` lies above `high`, the same holds mirrored.
 * - Otherwise values from `low` to `high` are optimum and the rest are
 *   suboptimal.
 *
 * Values exactly on a boundary resolve toward the better region, as Chromium
 * and Gecko do.
 */
export function meterRegion(bounds: RCMeterBounds): RCMeterRegion {
  const min = finite(bounds.min) ? bounds.min : 0;
  const max = Math.max(min, finite(bounds.max) ? bounds.max : 1);
  const value = clamp(finite(bounds.value) ? bounds.value : 0, min, max);
  const low = clamp(finite(bounds.low) ? bounds.low : min, min, max);
  const high = clamp(finite(bounds.high) ? bounds.high : max, low, max);
  const optimum = clamp(finite(bounds.optimum) ? bounds.optimum : (min + max) / 2, min, max);

  if (optimum < low) {
    if (value <= low) {
      return 'optimum';
    }

    return value <= high ? 'suboptimal' : 'poor';
  }

  if (optimum > high) {
    if (value >= high) {
      return 'optimum';
    }

    return value >= low ? 'suboptimal' : 'poor';
  }

  return value >= low && value <= high ? 'optimum' : 'suboptimal';
}
