import { create } from "zustand";
import { clamp, mix } from "./math";

/** Hours. The lamp is lit from dusk to dawn, by the clock of this device. */
const DUSK = 18.5;
const DAWN = 5.5;
const PAPER = { day: "#ffffff", night: "#262d4a" };

const hourNow = () => {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
};

/** Runs in the head of the page, so that a night never starts with a white flash. */
export const NIGHT_BEFORE_PAINT = `{const d=new Date(),h=d.getHours()+d.getMinutes()/60;if(h>=${DUSK}||h<${DAWN})document.documentElement.dataset.night=""}`;

/** In memory only. The styles follow the same thing on the `html` element. */
export const useSky = create<{ night: boolean }>()(() => ({ night: false }));

/** Looks at the clock, and lets the page and the scene know if it got dark. */
export function lookOutside() {
  const hour = hourNow();
  const night = hour >= DUSK || hour < DAWN;
  document.documentElement.toggleAttribute("data-night", night);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", night ? PAPER.night : PAPER.day);
  if (useSky.getState().night !== night) useSky.setState({ night });
}

export interface Light {
  /** Which side it comes from, from -1 on the left to 1 on the right. */
  side: number;
  /** How high it stands, from 0 to 1. */
  height: number;
  /** How far a shadow reaches for each unit of height, across and down. */
  shadow: { x: number; y: number; color: string; strength: number };
}

export interface Sun extends Light {
  color: readonly [number, number, number];
  glow: number;
  /** Where it stands on the page, as a share of the width and the height. */
  x: number;
  y: number;
}

/** From the lamp, which hangs to the left of the bench. */
export const LAMPLIGHT: Light = {
  side: -0.8,
  height: 0.5,
  shadow: { x: 0.4, y: 0.125, color: "#10152f", strength: 0.32 },
};

const SUNRISE = 6;
const SUNSET = 18;
const SUNLIGHT: [hour: number, color: [number, number, number], glow: number][] = [
  [6, [255, 224, 198], 0.38],
  [8, [255, 233, 200], 0.36],
  [10.5, [255, 243, 214], 0.27],
  [12, [255, 247, 224], 0.24],
  [14, [255, 242, 210], 0.27],
  [16.3, [255, 227, 192], 0.36],
  [18, [255, 213, 186], 0.4],
];

/** Low and warm in the morning and the evening, high and pale at noon. */
export function sunNow(): Sun {
  const hour = clamp(hourNow(), SUNRISE, SUNSET);
  let i = 0;
  while (i < SUNLIGHT.length - 2 && hour > SUNLIGHT[i + 1][0]) i++;
  const [from, colorBefore, glowBefore] = SUNLIGHT[i];
  const [to, colorAfter, glowAfter] = SUNLIGHT[i + 1];
  const between = (hour - from) / (to - from);
  const blend = (c: 0 | 1 | 2) => mix(colorBefore[c], colorAfter[c], between);

  const day = (hour - SUNRISE) / (SUNSET - SUNRISE);
  const height = Math.max(0, Math.sin(day * Math.PI));
  const side = mix(-1, 1, day);
  return {
    side,
    height,
    shadow: {
      x: -side * (0.28 + 0.62 * Math.abs(side)),
      y: mix(0.2, 0.115, height),
      color: "#8d979f",
      strength: mix(0.25, 0.29, height),
    },
    color: [blend(0), blend(1), blend(2)],
    glow: mix(glowBefore, glowAfter, between),
    x: mix(-0.1, 1.1, day),
    y: mix(0.13, -0.07, height ** 0.7),
  };
}
