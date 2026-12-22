import { smooth } from "./math";

type Colour = [number, number, number];

export interface Light {
  /** The depths of the fog. */
  shade: Colour;
  /** The air around it. */
  sky: Colour;
}

/** Fog through the day, by hour. Always light enough for dark words. */
const DAY: [hour: number, shade: Colour, sky: Colour][] = [
  [0, [0.56, 0.63, 0.76], [0.945, 0.957, 0.98]],
  [4.5, [0.58, 0.64, 0.76], [0.95, 0.96, 0.98]],
  [6.5, [0.89, 0.74, 0.66], [1, 0.984, 0.96]],
  [9, [0.6, 0.68, 0.73], [0.998, 0.994, 0.985]],
  [12, [0.55, 0.66, 0.73], [0.995, 0.996, 0.996]],
  [16, [0.58, 0.66, 0.72], [0.998, 0.993, 0.984]],
  [18.2, [0.76, 0.65, 0.74], [1, 0.97, 0.968]],
  [20, [0.65, 0.65, 0.78], [0.962, 0.96, 0.982]],
  [24, [0.56, 0.63, 0.76], [0.945, 0.957, 0.98]],
];

const mix = (from: Colour, to: Colour, amount: number) =>
  from.map((value, i) => value + (to[i] - value) * amount) as Colour;

/** The light for the visitor's own clock. Nothing is looked up or sent. */
export function daylight(date: Date): Light {
  const hour = date.getHours() + date.getMinutes() / 60;
  const next = DAY.findIndex(([at]) => at > hour);
  const [from, shadeBefore, skyBefore] = DAY[next - 1];
  const [to, shadeAfter, skyAfter] = DAY[next];
  const amount = smooth((hour - from) / (to - from));
  return {
    shade: mix(shadeBefore, shadeAfter, amount),
    sky: mix(skyBefore, skyAfter, amount),
  };
}

/** Moves one light a little closer to another. */
export const towards = (from: Light, to: Light, amount: number): Light => ({
  shade: mix(from.shade, to.shade, amount),
  sky: mix(from.sky, to.sky, amount),
});
