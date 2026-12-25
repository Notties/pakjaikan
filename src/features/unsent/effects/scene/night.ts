import { smooth, span } from "../math";
import { type Life, TURN } from "./life";
import { steady } from "./pencil";
import { at, BULB } from "./place";

/** Seconds a z rises, and between two of them. */
const Z_LASTS = 4.2;
const Z_EVERY = 2.4;
const HEAD = at(1.62, 0.44, 1.1);

/** A round light without an edge. */
export function drawLight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  strength: number,
  color = "255 226 160",
) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, size);
  for (const [at, share] of [[0, 1], [0.35, 0.38], [0.7, 0.09], [1, 0]])
    light.addColorStop(at, `rgb(${color} / ${strength * share})`);
  ctx.fillStyle = light;
  ctx.fillRect(x - size, y - size, size * 2, size * 2);
}

/** The light around the bulb, and two moths that like it. */
export function drawLamplight(ctx: CanvasRenderingContext2D, { time, lamp, opening }: Life) {
  if (lamp <= 0) return;
  const [x, y] = BULB;
  const strength = (0.94 + 0.06 * Math.sin(time * 0.9)) * lamp;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  drawLight(ctx, x, y, 210, 0.3 * strength);
  drawLight(ctx, x, y + 3, 34, 0.75 * strength, "255 240 200");
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha *= opening === null ? 1 : span(opening, 6, 7.5);
  ctx.fillStyle = "rgb(246 238 220 / 0.85)";
  for (const i of [0, 1]) {
    const round = time * (0.55 + 0.17 * i) + i * 2.4;
    const mothX = x + Math.cos(round) * (34 + 12 * Math.sin(round * 0.7)) + i * 8;
    const mothY = y + 16 + Math.sin(round * 1.35) * 17;
    const wing = 2.6 * Math.abs(Math.sin(time * 15 + i)) + 0.5;
    ctx.beginPath();
    ctx.ellipse(mothX - 1.8, mothY, wing, 1.7, -0.5, 0, TURN);
    ctx.ellipse(mothX + 1.8, mothY, wing, 1.7, 0.5, 0, TURN);
    ctx.fill();
  }
  ctx.restore();
}

/** A small z rises from the sleeping cat, and then another. */
export function drawSleep(ctx: CanvasRenderingContext2D, time: number) {
  ctx.save();
  ctx.font = "italic 15px Mali";
  ctx.fillStyle = "#d9d8ea";
  const { globalAlpha } = ctx;
  for (let since = time % Z_EVERY; since < Z_LASTS && since < time; since += Z_EVERY) {
    ctx.save();
    ctx.globalAlpha = globalAlpha * 0.85 * Math.sin((Math.PI * since) / Z_LASTS);
    ctx.translate(HEAD[0] + since * 7 + Math.sin(since * 1.4) * 4, HEAD[1] - since * 11);
    ctx.scale(0.7 + since * 0.14, 0.7 + since * 0.14);
    ctx.fillText("z", 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

/** A few stars near the top, away from the name. `time` is null when nothing may move. */
export function drawStars(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  alpha: number,
  time: number | null,
) {
  if (alpha <= 0.01) return;
  ctx.fillStyle = "#eef0ff";
  for (let i = 0; i < 26; i++) {
    const x = steady(i * 5.3 + 0.7) * width;
    const y = height * (0.02 + steady(i * 2.9 + 4) * 0.42);
    if (y < 74 && Math.abs(x - width / 2) < 110) continue;
    const twinkle =
      time === null
        ? 0.8
        : 0.62 + 0.38 * Math.sin(time * (0.5 + steady(i) * 0.9) + i * 2);
    ctx.globalAlpha = alpha * twinkle * (0.45 + 0.5 * steady(i * 7.7));
    ctx.beginPath();
    ctx.arc(x, y, 0.65 + steady(i * 3.3) * 0.75, 0, TURN);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Where the firefly of the opening is, and how bright. */
export interface Firefly {
  x: number;
  y: number;
  light: number;
}

export function drawFirefly(ctx: CanvasRenderingContext2D, { x, y, light }: Firefly) {
  if (light <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  drawLight(ctx, x, y, 64, 0.55 * light, "255 226 140");
  drawLight(ctx, x, y, 9, 0.95 * light, "255 246 200");
  ctx.restore();
  ctx.fillStyle = `rgb(255 250 222 / ${light})`;
  ctx.beginPath();
  ctx.arc(x, y, 1.5, 0, TURN);
  ctx.fill();
}

/** The lamp flickers before it stays on. */
export const lampAt = (time: number) =>
  time < 5 ? 0
  : time < 5.09 ? 0.55
  : time < 5.2 ? 0.2
  : 0.5 + 0.5 * smooth(span(time, 5.2, 5.9));
