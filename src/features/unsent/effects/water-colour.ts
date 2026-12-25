import { clamp, mix, smooth, span } from "./math";

/** Pixels of room around the button that the colour may run into. */
export const SPILL = 28;
/** Points of the wash for each pixel. It is soft, so fewer will do. */
const FINE = 0.6;
/** How far the wash runs past the button to the sides. */
const PAST = 6;

type Color = readonly [number, number, number];
const COLORS: Record<"day" | "night", readonly [Color, Color]> = {
  day: [[160, 202, 166], [170, 206, 214]],
  night: [[92, 146, 140], [92, 126, 168]],
};
const STRENGTH = 0.61;

/** Soft hills between 0 and 1, the same every time. */
function hills(x: number, y: number, seed: number) {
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
const cloud = (x: number, y: number, seed: number) =>
  hills(x, y, seed) * 0.55 +
  hills(x * 2.1, y * 2.1, seed + 1) * 0.3 +
  hills(x * 4.3, y * 4.3, seed + 2) * 0.15;

/** The smaller of two, without a corner where they meet. Water has none. */
function rounded(one: number, other: number) {
  const close = Math.max(0, 1 - Math.abs(one - other) / 22);
  return Math.min(one, other) - close * close * 5.5;
}

export interface WaterColour {
  /** Shows the wash as far as it has spread, from 0 to 1. */
  paint: (amount: number, night: boolean) => void;
  /** Where it starts from, across the button from 0 to 1. */
  start: (from: number) => void;
}

/**
 * A wash of water colour behind the button. It spreads from under the finger,
 * and gathers a little where the water stops. With `calm` it only fades in.
 * Returns null when the browser cannot draw.
 */
export function createWaterColour(
  canvas: HTMLCanvasElement,
  { width, height }: { width: number; height: number },
  calm: boolean,
): WaterColour | null {
  const ctx = canvas.getContext("2d");
  const wide = Math.round((width + SPILL * 2) * FINE);
  const tall = Math.round((height + SPILL * 2) * FINE);
  if (!ctx || !width || !height) return null;
  canvas.width = wide;
  canvas.height = tall;

  const image = ctx.createImageData(wide, tall);
  const [edge, tint, grain, delay, arrives] = Array.from(
    { length: 5 },
    () => new Float32Array(wide * tall),
  );
  /** Runs `visit` for every point, with where that is from the middle. */
  const everywhere = (visit: (i: number, x: number, y: number) => void) => {
    for (let row = 0, i = 0; row < tall; row++)
      for (let column = 0; column < wide; column++, i++)
        visit(i, (column + 0.5) / FINE - SPILL - width / 2, (row + 0.5) / FINE - SPILL - height / 2);
  };

  const straight = width / 2 + PAST - 25;
  everywhere((i, x, y) => {
    // The same patch of hills for every button, with its corner at the top left.
    const u = x + width / 2 + 30;
    const v = y + height / 2 + 20;
    // How far inside the wash this is. Its outline wanders a little.
    edge[i] =
      25 +
      (hills(u / 34, v / 30, 3) - 0.5) * 11 +
      (hills(u / 13, v / 13, 8) - 0.5) * 3 -
      Math.hypot(Math.max(0, Math.abs(x) - straight), y * 1.06);
    tint[i] = smooth(span(cloud(u / 46, v / 30, 11), 0.36, 0.64));
    grain[i] = 0.88 + 0.24 * cloud(u / 5, v / 5, 21);
    delay[i] = (hills(u / 40, v / 26, 5) - 0.5) * 0.28;
  });

  const start = (from: number) => {
    const middle = (clamp(from, 0.16, 0.84) - 0.5) * width;
    const reach = width / 2 + PAST + Math.abs(middle);
    everywhere((i, x, y) => {
      arrives[i] = Math.hypot(x - middle, y * 2.3) / reach + delay[i];
    });
  };
  start(0.5);

  return {
    start,
    paint(amount, night) {
      const [one, other] = COLORS[night ? "night" : "day"];
      const front = calm ? 9 : amount * 1.5;
      const { data } = image;
      for (let i = 0, at = 0; i < edge.length; i++, at += 4) {
        const inside = rounded(edge[i], (front - arrives[i]) * 40);
        if (inside <= 0 || !amount) {
          data[at + 3] = 0;
          continue;
        }
        for (let c = 0; c < 3; c++) data[at + c] = mix(one[c], other[c], tint[i]);
        const rim = 0.2 * Math.exp(-(((inside - 2.4) / 2.2) ** 2));
        const body = 0.62 + 0.2 * Math.exp(-inside / 9);
        data[at + 3] =
          255 * (body + rim) * STRENGTH * grain[i] * smooth(clamp(inside / 3)) * (calm ? amount : 1);
      }
      ctx.putImageData(image, 0, 0);
    },
  };
}
