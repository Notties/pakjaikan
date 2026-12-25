import { between, clamp } from "../math";

export interface Wind {
  /** Now and then a long soft gust, on top of the little there always is. */
  gust: number;
  goal: number;
  /** Seconds the gust still lasts, and until the next one. */
  left: number;
  next: number;
  phase: number;
}

export const newWind = (): Wind => ({ gust: 0, goal: 0, left: 0, next: 5, phase: 0 });

export function blow(wind: Wind, strength: number, lasts: number) {
  wind.goal = strength;
  wind.left = lasts;
  wind.next = 9;
}

/** `push` is wind that comes from the button being held or a letter leaving. */
export function stepWind(wind: Wind, dt: number, push = 0) {
  if ((wind.next -= dt) < 0) {
    blow(wind, between(0.7, 1.2), 2.6);
    wind.next = between(9, 15);
  }
  if ((wind.left -= dt) < 0) wind.goal = 0;
  const goal = Math.max(wind.goal, push);
  wind.gust += (goal - wind.gust) * clamp(dt * (goal ? 1.1 : 0.6));
  wind.phase += dt * (1.15 + wind.gust * 1.5);
}

/** How far something at `x` bends. */
export const windAt = ({ gust, phase }: Wind, x: number, late = 0) =>
  (0.35 + gust) * Math.sin(phase - x * 0.9 - late) + gust * 0.55;
