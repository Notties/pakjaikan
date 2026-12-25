import { between, clamp, curve, smooth, span } from "../math";
import type { Point } from "./pencil";
import { drawAlong, drawWings } from "./pictures";
import { at, insideEdge, PERCH, WIDTH } from "./place";

/** Seconds of the flight there and away. */
const COMES = 3;
const GOES = 3.4;
const [X, Y] = at(PERCH.x, PERCH.y, PERCH.z);
const WAY_IN: readonly Point[] = [[WIDTH + 50, 60], [WIDTH - 120, 70], [X + 120, Y - 60], [X, Y]];
const WAY_OUT: readonly Point[] = [[X, Y], [X - 90, Y - 60], [X - 260, Y - 330], [-60, -20]];

/** A small bird that comes to sit with them for a while. */
export interface Guest {
  state: "away" | "comes" | "sits" | "goes";
  since: number;
  wait: number;
  x: number;
  y: number;
  beat: number;
  /** How far its head is turned, where it turns to, and when it next does. */
  look: number;
  looksTo: number;
  nextLook: number;
}

export const newGuest = (): Guest => ({
  state: "away", since: 0, wait: 1.6, x: 0, y: 0, beat: 0, look: 0, looksTo: 0, nextLook: 2,
});

/** It comes now, and stays longer. */
export function invite(guest: Guest) {
  if (guest.state === "away") guest.wait = Math.min(guest.wait, guest.since + 1.5);
  if (guest.state === "sits") guest.wait += 10;
}

const along = (way: readonly Point[], amount: number): Point => {
  const [a, b, c, d] = way;
  return [curve(a[0], b[0], c[0], d[0], amount), curve(a[1], b[1], c[1], d[1], amount)];
};

export function stepGuest(guest: Guest, dt: number, awake: boolean) {
  guest.since += dt;
  const become = (state: Guest["state"]) => Object.assign(guest, { state, since: 0 });
  switch (guest.state) {
    case "away":
      if (awake && guest.since > guest.wait) become("comes");
      break;
    case "comes":
      [guest.x, guest.y] = along(WAY_IN, 1 - (1 - clamp(guest.since / COMES)) ** 1.7);
      guest.beat += dt * (3.4 + 1.4 * smooth(clamp(guest.since - 2)));
      if (guest.since > COMES) {
        become("sits");
        guest.wait = between(14, 24);
        guest.nextLook = 1;
      }
      break;
    case "sits": {
      if ((guest.nextLook -= dt) < 0) {
        guest.looksTo = guest.looksTo ? 0 : 1;
        guest.nextLook = guest.looksTo ? between(1, 3) : between(2, 6);
      }
      const left = guest.looksTo - guest.look;
      guest.look += Math.sign(left) * Math.min(Math.abs(left), dt * 2.6);
      if (guest.since > guest.wait) {
        guest.looksTo = 0;
        if (guest.look < 0.02) become("goes");
      }
      break;
    }
    case "goes":
      [guest.x, guest.y] = along(WAY_OUT, clamp(guest.since / GOES) ** 1.5);
      guest.beat += dt * 4.6;
      if (guest.since > GOES) {
        become("away");
        guest.wait = between(5, 11);
      }
  }
}

export const isFlying = ({ state }: Guest) => state === "comes" || state === "goes";

export function drawGuest(ctx: CanvasRenderingContext2D, guest: Guest) {
  const { state, since, x, y } = guest;
  if (state === "away") return;
  ctx.save();
  if (state === "sits") {
    ctx.translate(0, -3 * Math.max(0, Math.sin(span(since, 0, 1 / 3) * Math.PI)));
    drawAlong(ctx, "bird-d", guest.look);
  } else {
    ctx.globalAlpha *= insideEdge(x, y);
    ctx.translate(x, y);
    ctx.rotate(
      state === "goes"
        ? 0.28 * smooth(clamp(since))
        : -0.12 + 0.2 * smooth(clamp(since - 2)),
    );
    drawWings(ctx, guest.beat, false);
  }
  ctx.restore();
}
