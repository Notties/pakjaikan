import type { LetterPicture } from "../../model/unsent.store";
import { clamp, ramp, smooth } from "../math";
import { GRAPHITE } from "./pencil";
import { drawWings } from "./pictures";

/** Seconds until the last bird has gone. */
export const LIFE = 6.6;
/** The colour of the words at night. */
const CHALK = "#ece9f4";
const START = 0.15;
const SOLID = 120;
/** About how many CSS pixels of ink one letter leaves. */
const INK_PER_LETTER = 45;
const MOST_BIRDS = 30;
/** How softly the words end where they are coming loose, in pixels. */
const SOFT_EDGE = 90;

interface Bit {
  x: number;
  y: number;
  /** Three chances, so no two bits move alike. */
  a: number;
  b: number;
  c: number;
}

/** Reads where there is ink, then spreads dust and birds evenly over it. */
function sample({ canvas, ratio, left, top }: LetterPicture) {
  const dust: Bit[] = [];
  const birds: Bit[] = [];
  const ctx = canvas.getContext("2d");
  if (!ctx) return { dust, birds };

  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const step = ratio >= 1.5 ? 3 : 1;
  let ink = 0;
  for (let i = 3; i < data.length; i += 4 * step) if (data[i] > SOLID) ink++;
  const letters = (ink * step) / ratio ** 2 / INK_PER_LETTER;
  const everyDust = Math.max(1, ink / (letters > 300 ? 4600 : 3000));
  const everyBird = ink / clamp(letters * 0.8, 10, MOST_BIRDS);

  let seen = 0;
  let nextDust = 0;
  let nextBird = everyBird / 2;
  for (let i = 3; i < data.length; i += 4 * step) {
    if (data[i] <= SOLID) continue;
    seen++;
    if (seen < nextDust && seen < nextBird) continue;
    const pixel = (i - 3) / 4;
    const bit = () => ({
      x: left + (pixel % canvas.width) / ratio,
      y: top + Math.floor(pixel / canvas.width) / ratio,
      a: Math.random(),
      b: Math.random(),
      c: Math.random(),
    });
    if (seen >= nextDust) {
      nextDust += everyDust;
      dust.push(bit());
    }
    if (seen >= nextBird) {
      nextBird += everyBird;
      birds.push(bit());
    }
  }
  // Far birds are small and pale, so they go behind the near ones.
  return { dust, birds: birds.sort((one, other) => one.b - other.b) };
}

/** The words that have not come loose yet: everything right of a soft edge. */
function drawWords(
  ctx: CanvasRenderingContext2D,
  { canvas, ratio, left, top, width: wide, height, opacity }: LetterPicture,
  edge: number,
) {
  const strip = (x: number, width: number, alpha: number) => {
    ctx.globalAlpha = alpha * opacity;
    ctx.drawImage(
      canvas,
      (x - left) * ratio, 0, width * ratio, height * ratio,
      x, top, width, height,
    );
  };
  const from = Math.round(edge);
  const right = left + wide;
  const step = 3;
  for (let x = 0; x < SOFT_EDGE; x += step)
    if (from + x >= left && from + x + step <= right)
      strip(from + x, step, (x + step / 2) / SOFT_EDGE);
  const solid = Math.max(left, from + SOFT_EDGE);
  if (solid < right) strip(solid, right - solid, 1);
}

/** Two strokes for the wings. `up` is where they beat, and the tips follow. */
function drawStrokes(
  ctx: CanvasRenderingContext2D,
  size: number,
  open: number,
  up: number,
  tip: number,
) {
  const body = size * 0.1 * open;
  const end = body - tip * size * 0.62;
  const outer = -size * (0.2 * open + up * 0.52);
  const inner = -size * (0.3 * open + up * 0.34);
  ctx.beginPath();
  ctx.moveTo(-size, end);
  ctx.bezierCurveTo(-size * 0.72, outer, -size * 0.3, inner, 0, body);
  ctx.bezierCurveTo(size * 0.3, inner, size * 0.72, outer, size, end);
  ctx.stroke();
}

/**
 * The words come loose from one side to the other. Strokes of them open into
 * small birds that leave together.
 */
function startFlight(picture: LetterPicture, night: boolean) {
  const { dust, birds } = sample(picture);
  let left = Infinity;
  let right = -Infinity;
  for (const { x } of dust) {
    left = Math.min(left, x);
    right = Math.max(right, x);
  }
  const span = Math.max(60, right - left);
  const wave = clamp(span / 210, 0.9, 2.1);
  /** Seconds since the soft edge passed a place. */
  const passed = (time: number, x: number, late: number) =>
    time - START - (wave * (x - left + late)) / (span + 100);

  /** Draws the moment `time` seconds in, on a page `width` wide. */
  return (ctx: CanvasRenderingContext2D, time: number, width: number) => {
    const edge = left - 90 + (span + 100) * clamp((time - START) / wave);
    if (edge < right) drawWords(ctx, picture, edge);
    // Nothing is left to show, so the picture of the words goes too.
    else picture.canvas.width = 0;

    ctx.fillStyle = night ? CHALK : "#4a4951";
    for (const { x, y, a, b, c } of dust) {
      const age = passed(time, x, 45 + a * 30) / (1.1 + b * 0.7);
      if (age <= 0 || age >= 1) continue;
      const gone = age * age;
      const size = 0.9 + c * 0.6;
      ctx.globalAlpha = 0.75 * Math.sin(Math.PI * Math.sqrt(age));
      ctx.fillRect(x + gone * (10 + c * 26), y - gone * (12 + b * 34), size, size);
    }

    ctx.strokeStyle = night ? CHALK : GRAPHITE;
    ctx.lineCap = ctx.lineJoin = "round";
    for (const { x, y, a, b, c } of birds) {
      const since = passed(time, x, 40) - a * 0.45;
      const age = since / (3.7 + (1 - b) * 0.8);
      if (age <= 0 || age >= 1) continue;

      // One curve for the whole flock, with a little room for each bird.
      const at = (age: number) => {
        const gone = age * age * (1.55 - 0.55 * age);
        return {
          x:
            x +
            gone * width * (0.3 + (c - 0.5) * 0.42) +
            Math.sin(age * 3.4 + c * 0.9) * 34 * gone,
          y: y - gone * (y + 70) * (0.86 + b * 0.3) - Math.sin(age * 2.6) * 14 * age,
        };
      };
      const here = at(age);
      const bank = clamp((at(age + 0.02).x - here.x) / 7, -1, 1) * 0.2;
      const open = ramp(since, 0, 1.15);
      const near = 0.62 + b * 0.62;
      const size = (3 + 8.5 * open) * near;

      // Slow wings that now and then only glide.
      const beat = since * (4.6 + a * 1.1) + c * 5;
      const effort =
        (0.45 + 0.55 * smooth(0.5 + 0.5 * Math.sin(since * 0.85 + a * 7))) * open;
      const up = Math.sin(beat) * effort;

      ctx.save();
      ctx.globalAlpha =
        ramp(since, 0, 0.55) * (1 - ramp(age, 0.62, 1)) * (0.55 + b * 0.45);
      ctx.translate(here.x, here.y + up * size * 0.16);
      ctx.rotate(bank + (c - 0.5) * 1.5 * (1 - open));
      ctx.lineWidth = 1.05 + near * 0.5;
      // A stroke of a word at first, which fills out into a bird.
      const { globalAlpha } = ctx;
      const full = ramp(since, 0.35, 1);
      ctx.globalAlpha = globalAlpha * (1 - full);
      if (full < 1) drawStrokes(ctx, size, open, up, Math.sin(beat - 0.75) * effort);
      ctx.globalAlpha = globalAlpha * full;
      const flip = at(age + 0.02).x > here.x;
      const scale = (0.1 + 0.26 * open) * near;
      ctx.scale(flip ? -scale : scale, scale);
      if (full > 0) drawWings(ctx, beat / 2.4, night);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };
}

/**
 * Reads the picture one frame after the letter went, so that the page does not
 * have to change and read it all at once. Nothing moves that early.
 */
export function flyAway(picture: LetterPicture, night: boolean) {
  let flight: ReturnType<typeof startFlight> | null = null;
  return (ctx: CanvasRenderingContext2D, time: number, width: number) => {
    flight ??= startFlight(picture, night);
    flight(ctx, time, width);
  };
}
