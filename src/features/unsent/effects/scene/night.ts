import { clamp, mix, smooth } from "../math";
import { LAMP } from "./garden";
import { newSheet, steady, TURN } from "./pencil";
import { drawButterfly } from "./visitors";

/** Where the light of the lamp reaches, in the units of the friends. */
const REACH = { x: -210, y: -250, width: 560, height: 490 };
const [LAMP_X, LAMP_Y] = LAMP;

const bell = (away: number, wide: number) => Math.exp((-away * away) / (2 * wide * wide));

let lamplight: HTMLCanvasElement | null = null;

/**
 * Worked out once: a small halo, a wide soft fall of light, and a pool on the
 * ground under the bench.
 */
export function drawLamplight() {
  if (lamplight) return lamplight;
  const coarse = 2;
  const { canvas, ctx } = newSheet(REACH.width / coarse, REACH.height / coarse, 1);
  const { width, height } = canvas;
  const image = ctx.createImageData(width, height);
  for (let row = 0; row < height; row++)
    for (let column = 0; column < width; column++) {
      const x = column * coarse + REACH.x - LAMP_X;
      const y = row * coarse + REACH.y - LAMP_Y;
      const away = Math.hypot(x, y);
      const halo = 0.4 * bell(away, 13) + 0.13 * bell(away, 34) + 0.035 * bell(away, 80);
      const below = clamp((y + 10) / 60) * (1 - smooth(clamp((y - 190) / 60)));
      const angle = Math.atan2(x - Math.max(0, y) * 0.24, Math.max(1, y + 38));
      const falling = 0.13 * smooth(clamp(below)) * bell(angle, 0.44);
      const pool = 0.24 * bell((x - 72) / 135, 0.62) * bell((y - 226) / 11, 1);
      const edge =
        smooth(clamp((Math.min(column, width - 1 - column) * coarse) / 50)) *
        smooth(clamp((Math.min(row, height - 1 - row) * coarse) / 40));
      const near = clamp(1 - away / 90);
      const i = (row * width + column) * 4;
      image.data[i] = 255;
      image.data[i + 1] = mix(204, 226, near);
      image.data[i + 2] = mix(128, 170, near);
      // A little noise hides the steps between such dark colours.
      image.data[i + 3] =
        (halo + falling + pool) * edge * 255 + (Math.random() - 0.5) * 2.2;
    }
  ctx.putImageData(image, 0, 0);
  return (lamplight = canvas);
}

export interface NightView {
  /** Where 0, 0 of the drawing is on the page, and its scale. */
  x: number;
  y: number;
  scale: number;
  width: number;
  height: number;
}

/**
 * Lets everything drawn so far sink into the dark, less so near the lamp, and
 * then lights the lamp. `lit` is how far it is on, and `alpha` how clearly the
 * lamp itself shows. `time` is null when nothing should move.
 */
export function drawLampLit(
  ctx: CanvasRenderingContext2D,
  { x, y, scale, width, height }: NightView,
  { lit, alpha, time }: { lit: number; alpha: number; time: number | null },
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-atop";
  const heart = [LAMP_X + 30, LAMP_Y + 70] as const;
  const dark = ctx.createRadialGradient(...heart, 20, ...heart, 330);
  // Almost black, so everything darkens by the same share and lines stay clear.
  for (const [at, depth] of [[0, 0.02], [0.35, 0.07], [0.7, 0.2], [1, 0.34]])
    dark.addColorStop(at, `rgb(9 11 34 / ${mix(0.34, depth, lit).toFixed(3)})`);
  ctx.fillStyle = dark;
  ctx.fillRect(-x / scale, -y / scale, width / scale, height / scale);

  if (lit > 0) {
    const hum = time === null ? 1 : 0.97 + 0.03 * Math.sin(time * 1.3) * Math.sin(time * 0.7);
    ctx.globalCompositeOperation = "destination-over";
    ctx.globalAlpha = lit * alpha * hum;
    ctx.drawImage(drawLamplight(), REACH.x, REACH.y, REACH.width, REACH.height);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = lit * alpha;
    const bulb = ctx.createRadialGradient(LAMP_X, LAMP_Y + 2, 1, LAMP_X, LAMP_Y + 2, 17);
    bulb.addColorStop(0, "rgb(255 246 216 / 0.95)");
    bulb.addColorStop(0.35, "rgb(255 232 176 / 0.5)");
    bulb.addColorStop(1, "rgb(255 220 150 / 0)");
    ctx.fillStyle = bulb;
    ctx.beginPath();
    ctx.ellipse(LAMP_X, LAMP_Y + 2, 17, 14, 0, 0, TURN);
    ctx.fill();
  }
  ctx.restore();
}

/** A small moth goes round the lamp. In the units of the friends. */
export function drawMoth(ctx: CanvasRenderingContext2D, time: number, alpha: number) {
  const round = time * 1.1;
  drawButterfly(ctx, {
    x: LAMP_X + Math.sin(round) * 17 + Math.sin(round * 2.7) * 4,
    y: LAMP_Y + 10 + Math.cos(round * 1.3) * 9,
    size: 0.6,
    beat: time * 11,
    turn: Math.sin(round) * 0.5,
    alpha: alpha * 0.85,
  });
}

/** Two small z rise from the cat, one after the other. */
export function drawSleep(ctx: CanvasRenderingContext2D, time: number, alpha: number) {
  ctx.save();
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = "#d5d8ec";
  ctx.lineWidth = 1.25;
  for (const i of [0, 1]) {
    const risen = ((time + i * 2.6) % 5.2) / 5.2;
    const size = 2.6 + risen * 2.6;
    const x = 262 + risen * 15 + Math.sin(risen * 5 + i) * 2.5;
    const y = 140 - risen * 31;
    ctx.globalAlpha = alpha * 0.75 * Math.sin(Math.PI * Math.min(1, risen * 1.05));
    ctx.beginPath();
    ctx.moveTo(x - size, y - size);
    ctx.lineTo(x + size, y - size);
    ctx.lineTo(x - size, y + size);
    ctx.lineTo(x + size, y + size);
    ctx.stroke();
  }
  ctx.restore();
}

/** A few stars near the top, away from the name and the sound button. */
export function drawStars(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  alpha: number,
  time: number | null,
) {
  if (alpha <= 0.01) return;
  ctx.fillStyle = "#eef0ff";
  for (let i = 0; i < 15; i++) {
    const x = steady(i * 5.3 + 0.7) * width;
    const y = height * (0.02 + steady(i * 2.9 + 4) * 0.24);
    const nearName = Math.abs(x - width / 2) < 110;
    const nearSound = width < 700 && x > width - 70;
    if (y < 74 && (nearName || nearSound)) continue;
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

/** Specks of dust that show in the light, by day and by lamp. */
export function drawSpecks(
  ctx: CanvasRenderingContext2D,
  { width, height, ground, night }: { width: number; height: number; ground: number; night: boolean },
  time: number,
  alpha: number,
) {
  if (alpha <= 0) return;
  ctx.fillStyle = night ? "#ffe7a6" : "#ead4a4";
  for (let i = 0; i < 10; i++) {
    const own = steady(i * 8.3 + 1);
    const pace = 0.5 + steady(i * 2.9);
    const risen = (own + time * 0.012 * pace) % 1;
    const x = (steady(i * 3.7 + 2) + Math.sin(time * 0.13 * pace + i) * 0.05) * width;
    const twinkle = 0.5 + 0.5 * Math.sin(time * (0.6 + pace * 0.5) + i * 2.1);
    ctx.globalAlpha = alpha * 0.62 * twinkle * Math.sin(risen * Math.PI);
    ctx.beginPath();
    ctx.arc(x, ground + 6 - risen * height * 0.5, 0.8 + own * 1.1, 0, TURN);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
