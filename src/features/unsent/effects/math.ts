export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

/** Eases a value between 0 and 1 at both ends. */
export const smooth = (value: number) => value * value * (3 - 2 * value);

export const mix = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;

/** How far `time` has come between two moments, eased. */
export const ramp = (time: number, from: number, to: number) =>
  smooth(clamp((time - from) / (to - from)));

export const between = (min: number, max: number) =>
  min + Math.random() * (max - min);
