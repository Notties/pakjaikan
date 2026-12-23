import { clamp, smooth, span } from "../math";
import { newSheet, steady, TURN } from "./pencil";

interface Field {
  width: number;
  height: number;
  ground: number;
  scale: number;
  night: boolean;
}

/** Seconds until every flower and petal has gone after the letter. */
const LEAVES = 5.2;
/** Seconds the flowers take to open when a tap let the letter go. */
const CATCHES_UP = 1.2;

const KINDS: [petal: string, edge: string][] = [
  ["#ecc6c1", "#c99a94"],
  ["#c2d3e2", "#92abc2"],
  ["#f0dcae", "#cdb06f"],
  ["#e6b9b6", "#c08f8b"],
  ["#d9cfe6", "#ab9cc2"],
];
const HEART = "#f3dfa6";
const STEM = { day: "#9dbb9b", night: "#6f927a" };

/** Three chances of its own for each one, so no two are alike. */
const chances = (count: number, seed: number) =>
  Array.from({ length: count }, (_, i) => ({
    a: steady(i * 2.3 + seed),
    b: steady(i * 6.7 + seed + 1),
    c: steady(i * 9.1 + seed + 3),
    kind: i % KINDS.length,
  }));

const FLOWERS = chances(280, 6)
  .map((flower, i) => ({ ...flower, i, place: steady(i * 4.7 + 2) }))
  // Those further down stand in front.
  .sort((one, other) => one.c - other.c);
const PETALS = chances(64, 8);

/** The size a head is drawn at once, which is about the largest it is shown. */
const HEAD = 6;
const SHEET = 20;

/** One head of each kind, drawn once and used again and again. */
const drawHeads = () =>
  KINDS.map(([petal, edge], kind) => {
    const { canvas, ctx } = newSheet(SHEET, SHEET, 4);
    ctx.translate(SHEET / 2, SHEET / 2);
    ctx.fillStyle = petal;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 5; i++) {
      const at = (i / 5) * TURN + kind;
      ctx.beginPath();
      ctx.arc(Math.cos(at) * HEAD * 0.8, Math.sin(at) * HEAD * 0.8, HEAD * 0.66, 0, TURN);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = HEART;
    ctx.beginPath();
    ctx.arc(0, 0, HEAD * 0.5, 0, TURN);
    ctx.fill();
    return canvas;
  });

function drawFlowers(
  ctx: CanvasRenderingContext2D,
  heads: HTMLCanvasElement[],
  { width, ground, scale, night }: Field,
  open: number,
  time: number,
) {
  // As close together on a computer as on a phone.
  const many = width / 5 + 18;
  const tops: { x: number; y: number; size: number; kind: number }[] = [];
  ctx.globalAlpha = night ? 0.85 : 0.95;
  ctx.strokeStyle = night ? STEM.night : STEM.day;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (const { i, place, a, b, c, kind } of FLOWERS) {
    if (i > many) continue;
    const x = -10 + place * (width + 20);
    // They start around the bench and spread to both sides.
    const far = Math.abs(x - width / 2) / Math.max(200, width / 2);
    const comes = far * 0.5 + a * 0.22;
    const grown = smooth(span(open, comes, comes + 0.26));
    if (grown <= 0.01) continue;

    const tall = (13 + b * 34) * Math.min(1.25, scale + 0.1) * grown;
    const foot = ground + 1 + c * 9;
    const head = x + Math.sin(time * 1.4 + x * 0.02) * tall * 0.13;
    ctx.moveTo(x, foot);
    ctx.quadraticCurveTo(x, foot - tall * 0.6, head, foot - tall);
    const size = smooth(span(grown, 0.45, 1)) * (3.1 + a * 2.2);
    if (size > 0.3) tops.push({ x: head, y: foot - tall, size, kind });
  }
  ctx.stroke();
  for (const { x, y, size, kind } of tops) {
    const side = (SHEET * size) / HEAD;
    ctx.drawImage(heads[kind], x - side / 2, y - side / 2, side, side);
  }
}

const GLOW = 10;

/** By night, every other petal is a small light. */
function drawGlow() {
  const { canvas, ctx } = newSheet(GLOW * 2, GLOW * 2, 4);
  const light = ctx.createRadialGradient(GLOW, GLOW, 0, GLOW, GLOW, GLOW);
  light.addColorStop(0, "rgb(255 244 190)");
  light.addColorStop(0.2, "rgb(255 230 150 / 0.75)");
  light.addColorStop(1, "rgb(255 214 120 / 0)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, GLOW * 2, GLOW * 2);
  return canvas;
}

function drawPetals(
  ctx: CanvasRenderingContext2D,
  glow: HTMLCanvasElement,
  { width, height, ground, night }: Field,
  open: number,
  time: number,
  gone: number,
) {
  const rises = Math.max(0, ground - 14 - height * 0.15);
  for (const [i, { a, b, c, kind }] of PETALS.entries()) {
    const here = smooth(span(open, 0.3 + a * 0.45, 0.5 + a * 0.45));
    if (here <= 0) continue;
    const along = (time * (0.13 + b * 0.06) + c) % 1;
    const age = clamp(gone / (LEAVES * (0.6 + a * 0.35)));
    const away = age * age;
    const x =
      a * width +
      Math.sin(along * 5 + i) * 34 +
      (0.5 - a) * width * along * 0.35 +
      away * width * (0.2 + b * 0.4);
    const y = ground - 14 - along * rises - away * height * 0.6;
    const alpha = here * Math.sin(Math.PI * along) * (1 - smooth(span(age, 0.6, 1)));
    if (alpha <= 0.01) continue;

    ctx.globalAlpha = alpha * 0.95;
    if (night && i % 2) {
      const size = 5 + b * 5;
      ctx.drawImage(glow, x - size, y - size, size * 2, size * 2);
      continue;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * (0.8 + b) + i);
    ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(time * 1.3 + i)));
    [ctx.fillStyle, ctx.strokeStyle] = KINDS[kind];
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.6 + b * 2, 2.8 + b, 0, 0, TURN);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Flowers open along the ground as the button is held, and their petals rise
 * past the words. They close again when it is lifted early, and leave with the
 * letter when it goes.
 */
export function createMeadow() {
  const heads = drawHeads();
  const glow = drawGlow();
  let open = 0;
  /** Runs a little faster the longer the button is held. */
  let time = 0;
  /** Seconds since the letter went, or null before that. */
  let gone: number | null = null;

  return {
    get any() {
      return open > 0 || gone !== null;
    },
    /** The letter goes, however far the flowers have come. */
    leave() {
      gone = 0;
    },
    paint(ctx: CanvasRenderingContext2D, field: Field, held: number, dt: number) {
      if (gone === null) {
        open = held;
      } else {
        gone += dt;
        open = clamp(open + dt / CATCHES_UP);
        if (gone > LEAVES) {
          gone = null;
          open = 0;
        }
      }
      if (open <= 0) return;
      time += dt * (0.55 + open * 1.15);
      const since = gone ?? 0;
      ctx.save();
      ctx.lineCap = "round";
      drawFlowers(ctx, heads, field, open * (1 - smooth(span(since, 1.4, 4.2))), time);
      drawPetals(ctx, glow, field, open, time, since);
      ctx.restore();
    },
  };
}
