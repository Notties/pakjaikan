import { smooth, span } from "../math";
import { draw, drawAlong, drawRound } from "./pictures";

/** Seconds of one breath, sitting up and leaning, and of the way between them. */
const BREATH = { up: 4.6, on: 5.4 };
const LEANS = 3;
/** Seconds she stays leaning, and sitting up after that. */
const STAYS = 20;
const SITS = 7;

/** She sits up at first, then rests her head on his shoulder, and later sits up again. */
export interface Pair {
  state: "up" | "lean" | "on" | "back";
  since: number;
  breath: number;
  wait: number;
}

export const newPair = (): Pair => ({ state: "up", since: 0, breath: 0, wait: 2.2 });

/** She leans on him soon, or stays there if she does already. */
export function comeCloser(pair: Pair) {
  if (pair.state === "up") pair.wait = Math.min(pair.wait, 0);
  else if (pair.state === "on") pair.wait = Math.max(pair.wait, pair.since + 6);
}

export function stepPair(pair: Pair, dt: number, awake: boolean) {
  pair.since += dt;
  const become = (state: Pair["state"], wait: number) =>
    Object.assign(pair, { state, wait, since: 0, breath: 0 });
  if (pair.state === "up" || pair.state === "on") {
    const breathsBefore = Math.floor(pair.breath);
    pair.breath += dt / BREATH[pair.state];
    // She only moves between two breaths, where the drawings meet.
    if (awake && pair.since > pair.wait && Math.floor(pair.breath) > breathsBefore)
      become(pair.state === "up" ? "lean" : "back", 0);
  } else if (pair.since > LEANS) {
    if (pair.state === "lean") become("on", STAYS);
    else become("up", SITS);
  }
}

export function drawPair(ctx: CanvasRenderingContext2D, pair: Pair, night: boolean) {
  draw(ctx, night ? "bench-n" : "bench-d");
  if (pair.state === "up") return drawRound(ctx, night ? "up-n" : "up-d", pair.breath);
  if (pair.state === "on")
    return drawRound(ctx, night ? "friends-n" : "friends-d", pair.breath);
  const leaned = smooth(span(pair.since, 0, LEANS));
  drawAlong(ctx, night ? "lean-n" : "lean-d", pair.state === "lean" ? leaned : 1 - leaned);
}

