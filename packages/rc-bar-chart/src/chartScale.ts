/** Axis tops, as a multiple of a power of ten, that divide into clean tick intervals. */
const MAX_STEPS = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8];

/** Tick counts to try, most preferred first. */
const INTERVALS = [5, 4, 6, 3];

const EPSILON = 1e-9;

/** Whether `value` is 1, 2, 2.5, or 5 times a power of ten: a clean tick interval. */
function isNiceInterval(value: number): boolean {
  const lead = value / 10 ** Math.floor(Math.log10(value) + EPSILON);

  return [1, 2, 2.5, 5, 10].some((step) => Math.abs(lead - step) < 1e-6);
}

/**
 * Rounds a positive value up to the next clean axis top: 1, 1.2, 1.5, 2, 2.5, 3,
 * 4, 5, 6, or 8 times a power of ten, each of which splits into three to six
 * clean ticks. Values at or below zero give 1.
 */
export function niceMax(value: number): number {
  if (!(value > 0) || !Number.isFinite(value)) {
    return 1;
  }

  const magnitude = 10 ** Math.floor(Math.log10(value));

  for (const step of MAX_STEPS) {
    // Guards against floating-point error such as 0.30000000000000004.
    if (value <= step * magnitude * (1 + 1e-12)) {
      return step * magnitude;
    }
  }

  return 10 * magnitude;
}

/**
 * Evenly spaced ticks from 0 to `max`, in the first of 5, 4, 6, or 3 intervals
 * whose size is 1, 2, 2.5, or 5 times a power of ten. A max with no such split,
 * such as an author's 1,750, gets 4 intervals.
 */
export function axisTicks(max: number): number[] {
  if (!(max > 0) || !Number.isFinite(max)) {
    return [0];
  }

  const intervals = INTERVALS.find((count) => isNiceInterval(max / count)) ?? 4;

  return Array.from({ length: intervals + 1 }, (_, index) => (max / intervals) * index);
}

/**
 * Which category labels to show so they don't overlap: every `step`th one,
 * counted back from the last, so the latest category is always labeled.
 */
export function labelStep(count: number, slotSize: number, labelSize: number): number {
  if (count <= 0 || !(slotSize > 0)) {
    return 1;
  }

  return Math.max(1, Math.ceil(labelSize / slotSize));
}
