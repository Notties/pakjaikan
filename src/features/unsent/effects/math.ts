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

/** How far `time` has come between two moments, at an even pace. */
export const span = (time: number, from: number, to: number) =>
  clamp((time - from) / (to - from));

/** Eases a value between 0 and 1, with a slower start and end than `smooth`. */
export const ease = (value: number) =>
  value * value * value * (value * (value * 6 - 15) + 10);

/** Goes a little past the end and settles back, like something that opens. */
export const spring = (value: number) => {
  const left = clamp(value) - 1;
  return value <= 0 ? 0 : 1 + 2.2 * left ** 3 + 1.2 * left ** 2;
};

/** A point on a curve from `a` to `d`, pulled towards `b` and `c`. */
export const curve = (a: number, b: number, c: number, d: number, at: number) => {
  const left = 1 - at;
  return left ** 3 * a + 3 * left ** 2 * at * b + 3 * left * at ** 2 * c + at ** 3 * d;
};
