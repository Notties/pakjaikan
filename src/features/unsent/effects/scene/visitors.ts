import { clamp, curve, mix, smooth, span } from "../math";
import { drawBird } from "./birds";
import { CAT_NOSE } from "./cat";
import { LAMP } from "./garden";
import { createPencil, deeper, TURN } from "./pencil";

/* Everything here but `drawFlyingBird` is in the units of the friends. */

export interface Visitor {
  x: number;
  y: number;
  alpha: number;
  /** On the cat's nose, for a moment. */
  landed?: boolean;
  size?: number;
  beat?: number;
  turn?: number;
}

/** Seconds it takes to come down onto the nose. */
const COMES = 1.5;
const comeDown = (time: number) => 1 - (1 - time / COMES) ** 2.2;
/** It wobbles less and less as it lands. */
const landing = (time: number) => 1 - smooth(span(time, COMES * 0.6, COMES));

export function drawButterfly(
  ctx: CanvasRenderingContext2D,
  { x, y, size = 1, beat = 0, turn = 0, alpha }: Visitor,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);
  ctx.lineCap = ctx.lineJoin = "round";
  const open = 0.18 + 0.82 * Math.abs(Math.cos(beat));
  for (const side of [-1, 1])
    for (const { at, rx, ry, angle, color } of [
      { at: [4.2, -3], rx: 4.3, ry: 3.2, angle: -0.6, color: "#c2d3e2" },
      { at: [3.3, 2.6], rx: 3, ry: 2.5, angle: 0.6, color: "#d6e2ec" },
    ]) {
      ctx.save();
      ctx.scale(side * open, 1);
      ctx.translate(at[0], at[1]);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, TURN);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = "#8297aa";
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.restore();
    }
  ctx.strokeStyle = "#75757f";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -3.5);
  ctx.lineTo(0, 4);
  ctx.stroke();
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(0, -3.5);
    ctx.quadraticCurveTo(side, -6, side * 2.6, -6.8);
  }
  ctx.stroke();
  ctx.restore();
}

/** Down onto the cat's nose, a moment there, then off towards the tree. */
export function butterflyAt(time: number): Visitor | null {
  const [noseX, noseY] = CAT_NOSE.day;
  const wobble = (amount: number) => ({
    x: Math.sin(time * 5.3) * 3.4 * amount,
    y: Math.sin(time * 7.9 + 1) * 2.6 * amount,
  });
  if (time < 0) return null;
  if (time < COMES) {
    const come = comeDown(time);
    const off = wobble(landing(time));
    return {
      x: curve(306, 300, 276, noseX, come) + off.x,
      y: curve(66, 104, 76, noseY, come) + off.y,
      size: mix(1, 0.8, come),
      beat: time * 15,
      turn: 0.35 * (1 - come),
      alpha: smooth(span(time, 0, 0.3)),
    };
  }
  if (time < 2.35)
    return {
      x: noseX,
      y: noseY,
      size: 0.8,
      beat: 0.5 + 0.75 * Math.sin((time - COMES) * 5),
      alpha: 1,
      landed: true,
    };
  const gone = span(time, 2.35, 5.65);
  if (gone >= 1) return null;
  const go = smooth(gone);
  const off = wobble(1.6 * smooth(clamp(gone * 4)));
  return {
    x: curve(noseX, 250, 120, -20, go) + off.x,
    y: curve(noseY, 40, -40, -52, go) + off.y,
    size: 0.8 + 0.2 * go + 0.6 * Math.sin(go * Math.PI),
    beat: time * 15,
    turn: -0.3 * Math.sin(gone * Math.PI),
    alpha: 1 - smooth(span(gone, 0.86, 1)),
  };
}

/** At night a firefly visits instead, and it goes to the lamp. */
export function fireflyAt(time: number): Visitor | null {
  const [noseX, noseY] = CAT_NOSE.night;
  const wobble = (amount: number) => ({
    x: Math.sin(time * 4.1) * 3 * amount,
    y: Math.sin(time * 6.3 + 1) * 2.4 * amount,
  });
  if (time < 0) return null;
  if (time < COMES) {
    const come = comeDown(time);
    const off = wobble(landing(time));
    return {
      x: curve(292, 284, 258, noseX, come) + off.x,
      y: curve(128, 154, 144, noseY, come) + off.y,
      alpha: smooth(span(time, 0, COMES / 4)),
    };
  }
  if (time < 2.3) return { x: noseX, y: noseY, alpha: 1, landed: true };
  const gone = span(time, 2.3, 4.65);
  if (gone >= 1) return null;
  const go = smooth(gone);
  const off = wobble(2 * smooth(clamp(gone * 4)) * (1 - go));
  return {
    x: curve(noseX, 262, 120, LAMP[0], go) + off.x,
    y: curve(noseY, 70, -30, LAMP[1] + 3, go) + off.y,
    alpha: 1,
  };
}

/** Its light also falls on whatever it passes. */
export function drawFirefly(
  ctx: CanvasRenderingContext2D,
  { x, y, alpha }: Visitor,
  time: number,
) {
  const light = (radius: number, stops: [number, string][]) => {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    for (const [at, color] of stops) glow.addColorStop(at, color);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TURN);
    ctx.fill();
  };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = "source-atop";
  light(46, [[0, "rgb(255 214 130 / 0.42)"], [1, "rgb(255 200 110 / 0)"]]);
  ctx.globalCompositeOperation = "source-over";
  light(13 * (0.82 + 0.18 * Math.sin(time * 4)), [
    [0, "rgb(255 246 190)"],
    [0.16, "rgb(255 234 150 / 0.85)"],
    [0.45, "rgb(255 222 130 / 0.26)"],
    [1, "rgb(255 214 120 / 0)"],
  ]);
  ctx.restore();
}

/** One bird, as two strokes of a pencil. In CSS pixels. */
export function drawFlyingBird(
  ctx: CanvasRenderingContext2D,
  bird: {
    x: number;
    y: number;
    size: number;
    /** From a stroke of a letter, at 0, to a bird, at 1. */
    open: number;
    beat: number;
    effort: number;
    turn?: number;
    alpha: number;
    line: number;
  },
  night: boolean,
) {
  const { x, y, size, open, beat, turn = 0, alpha, line } = bird;
  const effort = bird.effort * open;
  const up = Math.sin(beat) * effort;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y + up * size * 0.16);
  ctx.rotate(turn);
  ctx.strokeStyle = night ? "#dedcea" : "#5a5962";
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.lineWidth = line;
  drawBird(ctx, size, open, up, Math.sin(beat - 0.75) * effort);
  ctx.restore();
}

/** A small bird that sits on the back of the bench. Its feet are at 0, 0. */
export function drawSittingBird(ctx: CanvasRenderingContext2D, since: number, night: boolean) {
  const LEG = "#8c8a90";
  const WING = deeper("#93abc1", night);
  const pencil = createPencil(ctx, { night, light: null });
  pencil.redraw(0, 900);
  const nods = since % 4.6;
  const nod = nods < 0.35 ? -0.22 * Math.sin((nods / 0.35) * Math.PI) : 0;
  const hop = since < 0.4 ? Math.sin((since / 0.4) * Math.PI) * 2 : 0;
  ctx.save();
  ctx.translate(0, -hop);
  for (const x of [0, 3]) pencil.line([[x, 0], [x, 3]], 1.2, LEG);
  ctx.rotate((Math.sin(since * 0.9) * 0.05 + nod) * 0.5);
  pencil.shape([[-7, -7], [-4, -11], [1, -9], [6, -4], [13, -2], [6, 0.5], [-2, 1], [-7, -2]], "#c2d3e2", 1.6);
  pencil.line([[-1, -5], [3, -2.5], [7, -3]], 1.3, WING);
  pencil.line([[-7, -7.5], [-10.5, -6], [-7, -5.5]], 1.4, "#c0a07c");
  pencil.dot(-4.3, -7.4, 0.95, 0.95, "#55545c");
  ctx.restore();
}
