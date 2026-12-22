import type { LetterPicture } from "../../model/unsent.store";
import { clamp, ramp, smooth } from "../math";
import { type Leaves, putLeaf } from "./leaves";

/** Seconds until the last leaf has faded. */
export const LIFE = 5.6;
/** Seconds until the picture of the words is no longer needed. */
const PICTURE_GONE = 1.1;
const SOLID = 120;
/** About how many CSS pixels of ink one letter leaves. */
const INK_PER_LETTER = 45;

interface Bit {
  x: number;
  y: number;
  /** Three chances, so no two bits move alike. */
  a: number;
  b: number;
  c: number;
}

/** Reads where there is ink, then spreads dust and leaves evenly over it. */
function sample({ canvas, ratio, top, height }: LetterPicture) {
  const dust: Bit[] = [];
  const leaves: Bit[] = [];
  const first = Math.max(0, Math.floor(top * ratio));
  const rows = Math.min(canvas.height - first, Math.ceil(height * ratio));
  const ctx = canvas.getContext("2d");
  if (!ctx || rows <= 0) return { dust, leaves };

  const { data } = ctx.getImageData(0, first, canvas.width, rows);
  const step = ratio >= 1.5 ? 3 : 1;
  let ink = 0;
  for (let i = 3; i < data.length; i += 4 * step) if (data[i] > SOLID) ink++;
  const letters = (ink * step) / ratio ** 2 / INK_PER_LETTER;
  const everyDust = Math.max(1, ink / (letters > 300 ? 4600 : 3000));
  const everyLeaf = ink / clamp(letters * 0.8, 12, 64);

  let seen = 0;
  let nextDust = 0;
  let nextLeaf = everyLeaf / 2;
  for (let i = 3; i < data.length; i += 4 * step) {
    if (data[i] <= SOLID) continue;
    seen++;
    if (seen < nextDust && seen < nextLeaf) continue;
    const pixel = (i - 3) / 4;
    const bit = () => ({
      x: (pixel % canvas.width) / ratio,
      y: (Math.floor(pixel / canvas.width) + first) / ratio,
      a: Math.random(),
      b: Math.random(),
      c: Math.random(),
    });
    if (seen >= nextDust) {
      nextDust += everyDust;
      dust.push(bit());
    }
    if (seen >= nextLeaf) {
      nextLeaf += everyLeaf;
      leaves.push(bit());
    }
  }
  return { dust, leaves };
}

/** The words come apart into dust, and leaves blow out of them. */
export function scatter(picture: LetterPicture, sheets: Leaves) {
  const { canvas, ratio, opacity } = picture;
  const { dust, leaves } = sample(picture);

  /** Draws the moment `time` seconds in. */
  return (ctx: CanvasRenderingContext2D, time: number, ground: number) => {
    if (time < PICTURE_GONE) {
      ctx.globalAlpha = opacity * (1 - ramp(time, 0.1, PICTURE_GONE));
      ctx.drawImage(canvas, 0, 0, canvas.width / ratio, canvas.height / ratio);
    } else {
      canvas.width = 0;
    }

    ctx.fillStyle = "#4a5a46";
    for (const { x, y, a, b, c } of dust) {
      const age = (time - 0.15 - a * 0.9) / (1.5 + b * 0.6);
      if (age <= 0 || age >= 1) continue;
      const gone = smooth(age);
      const size = 1.1 + c * 0.7;
      ctx.globalAlpha = Math.min(1, age * 5) * (1 - ramp(age, 0.3, 1));
      ctx.fillRect(
        x - gone * (14 + c * 40) + Math.sin(b * 9 + age * 4) * 9 * gone,
        y + gone * (12 + b * 46),
        size,
        size,
      );
    }

    for (const { x, y, a, b, c } of leaves) {
      const since = time - 0.25 - a * 1.2;
      if (since <= 0) continue;
      const age = clamp(since / (2.3 + b * 1.1));
      const gone = age * age * (2.2 - 1.2 * age);
      const lands = c < 0.55;
      const rests = lands && age >= 1;
      putLeaf(ctx, sheets[Math.floor(b * (sheets.length - 0.01))], {
        x: x - gone * (30 + c * 90) + Math.sin(since * 1.9 + b * 9) * 22 * Math.min(1, since) * (1 - age * 0.6),
        y: y + gone * (lands ? ground + 5 + b * 16 - y : 90 + b * 170),
        angle: rests ? b * 0.8 - 0.2 : b * 6 + Math.sin(since * 2.1 + c * 6) * 0.9,
        scale: ramp(since, 0, 0.7) * (0.62 + b * 0.42),
        tilt: rests ? 0.6 : 0.5 + 0.5 * Math.abs(Math.cos(since * 1.6 + c * 5)),
        alpha:
          Math.min(1, since * 2) *
          (1 - (lands ? ramp(time, 4.3, 5.5) : ramp(age, 0.55, 1))),
      });
    }
    ctx.globalAlpha = 1;
  };
}
