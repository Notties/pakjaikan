import { mix, smooth } from "./math";

/** Soft hills between 0 and 1, the same every time. */
export function hills(x: number, y: number, seed: number) {
  const height = (i: number, j: number) => {
    const value = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const i = Math.floor(x);
  const j = Math.floor(y);
  const across = smooth(x - i);
  return mix(
    mix(height(i, j), height(i + 1, j), across),
    mix(height(i, j + 1), height(i + 1, j + 1), across),
    smooth(y - j),
  );
}
/** Hills with smaller ones on them, for colour that is never quite even. */
export const cloud = (x: number, y: number, seed: number) =>
  hills(x, y, seed) * 0.55 +
  hills(x * 2.1, y * 2.1, seed + 1) * 0.3 +
  hills(x * 4.3, y * 4.3, seed + 2) * 0.15;
