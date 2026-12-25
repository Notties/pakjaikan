import { cloud, hills } from "../hills";
import { clamp, mix, smooth, span } from "../math";
import type { View } from "./meadow";
import { newSheet, steady } from "./pencil";
import { groundAt, GROUND, isBlocked, WIDTH } from "./place";
import { type Wind, windAt } from "./wind";

/** The bench, where the grass sets out from, in the units of the drawing. */
const FROM = { x: 506, y: 575 };
/** The rows of the drawing where it thins out behind the bench. */
const THINS = { none: 285, full: 530 };
/** How many points the colour has. It is soft, so few will do. */
const POINTS = 15_000;
/** Share of the hold it takes to reach the edges of the page. */
const REACHES = 0.76;
const STRENGTH = { day: 0.62, night: 0.6 };
/** Units of ground between two tufts, and the most there can be. */
const APART = 58;
const MOST = 320;
/** Half the width that stays free for the button and its words, in CSS pixels. */
const FREE = 152;

type Color = readonly [number, number, number];
const COLORS: Record<"day" | "night", readonly [Color, Color]> = {
  day: [[186, 220, 164], [160, 208, 178]],
  night: [[66, 120, 92], [56, 104, 108]],
};
const BLADES = {
  day: ["#8fbd86", "#a5cb93", "#7fb08c"],
  night: ["#4f8a74", "#5d9a7c", "#467a78"],
};
const KINDS = 5;
const TUFT = { width: 40, height: 34 };

/** When the grass gets to a place, as a share of the hold. */
export function arrivesAt({ left, top, scale, width, height }: View, x: number, y: number) {
  const aside = Math.max(FROM.x + left / scale, (width - left) / scale - FROM.x);
  const below = (height - top) / scale - FROM.y;
  const across = (x - FROM.x) / Math.max(aside, 1);
  const down = (y - FROM.y) / (y > FROM.y ? Math.max(below, 200) : 330);
  return (Math.hypot(across, down) / Math.SQRT2) * REACHES;
}

/** A few blades that lean apart, drawn once and used again and again. */
function drawTuft(kind: number, night: boolean) {
  const { canvas, ctx } = newSheet(TUFT.width, TUFT.height, 3);
  const colors = BLADES[night ? "night" : "day"];
  const many = 3 + (kind % 3);
  ctx.translate(TUFT.width / 2, TUFT.height - 2);
  ctx.lineJoin = "round";
  for (let i = 0; i < many; i++) {
    const a = steady(kind * 17 + i * 3.1);
    const b = steady(kind * 11 + i * 5.7 + 2);
    const side = many === 1 ? 0 : (i / (many - 1)) * 2 - 1;
    const foot = side * 4;
    const lean = side * 8 + (a - 0.5) * 5;
    const tall = 13 + b * 13 - Math.abs(side) * 4;
    ctx.beginPath();
    ctx.moveTo(foot - 1.5, 0);
    ctx.quadraticCurveTo(foot - 1.4, -tall * 0.6, foot + lean, -tall);
    ctx.quadraticCurveTo(foot + 1.8, -tall * 0.5, foot + 1.5, 0);
    ctx.fillStyle = colors[(kind + i) % colors.length];
    ctx.fill();
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = night ? "#2f5a52" : "#6b9672";
    ctx.stroke();
  }
  return canvas;
}

interface Tuft {
  x: number;
  y: number;
  kind: number;
  size: number;
  comes: number;
}

/** Spreads tufts evenly over the ground, but not under the bench or the words. */
function sow(view: View): Tuft[] {
  const { left, top, scale, width, height } = view;
  const across = width / scale + 40;
  const deep = Math.max(0, (height - top) / scale - THINS.full + 60);
  const many = Math.min(MOST, Math.round((across * deep) / APART ** 2));
  return Array.from({ length: many }, (_, i) => {
    const x = -left / scale - 20 + ((i * 0.754878) % 1) * across;
    const y = THINS.full - 40 + ((i * 0.56984) % 1) * deep;
    return {
      x, y,
      kind: i % KINDS,
      size: 0.75 + steady(i * 4.3) * 0.5,
      comes: arrivesAt(view, x, y) + 0.05 + steady(i * 7.7) * 0.12,
    };
  })
    .filter(
      ({ x, y }) =>
        !isBlocked(groundAt(x, y)) &&
        (y < GROUND - 10 || Math.abs(x - WIDTH / 2) * scale > FREE),
    )
    .sort((one, other) => one.y - other.y);
}

/**
 * A meadow that spreads from the bench over the whole page: pale colour first,
 * then tufts of grass. The words stay clear of it.
 */
export function createGrass() {
  let laid = "";
  /** How far the colour on the sheet has come. */
  let painted = -1;
  let sheet: ReturnType<typeof newSheet> | null = null;
  let image: ImageData | null = null;
  /** For each point: how much colour there is, and when it comes. */
  let strength = new Float32Array();
  let comes = new Float32Array();
  let tufts: Tuft[] = [];
  let pictures: HTMLCanvasElement[] = [];

  const lay = (view: View, night: boolean) => {
    const { left, top, scale, width, height } = view;
    const cell = Math.max(4, Math.sqrt((width * height) / POINTS));
    const wide = Math.ceil(width / cell);
    const tall = Math.ceil(height / cell);
    sheet = newSheet(wide, tall, 1);
    image = sheet.ctx.createImageData(wide, tall);
    strength = new Float32Array(wide * tall);
    comes = new Float32Array(wide * tall);
    const [one, other] = COLORS[night ? "night" : "day"];
    for (let row = 0, i = 0; row < tall; row++)
      for (let column = 0; column < wide; column++, i++) {
        const x = (((column + 0.5) / wide) * width - left) / scale;
        const y = (((row + 0.5) / tall) * height - top) / scale;
        const u = x / 150 + 40;
        const v = y / 95 + 40;
        const thin = (hills(u * 0.8, v * 0.2, 31) - 0.5) * 190;
        strength[i] =
          smooth(span(y + thin, THINS.none, THINS.full)) * (0.72 + 0.42 * cloud(u, v, 17));
        comes[i] = arrivesAt(view, x, y) + (hills(u * 0.9, v * 0.9, 23) - 0.5) * 0.16;
        const tint = smooth(span(cloud(u * 0.7, v * 0.7, 5), 0.32, 0.68));
        for (let c = 0; c < 3; c++) image.data[i * 4 + c] = mix(one[c], other[c], tint);
      }
    tufts = sow(view);
    pictures = Array.from({ length: KINDS }, (_, kind) => drawTuft(kind, night));
  };

  return {
    /** Works everything out ahead, so that a hold starts at once. */
    ready(view: View, night: boolean) {
      const key = [view.left, view.top, view.scale, view.width, view.height, night].join();
      if (key === laid) return;
      laid = key;
      painted = -1;
      lay(view, night);
    },
    /** In the units of the drawing, as far as `shows` from 0 to 1. */
    draw(ctx: CanvasRenderingContext2D, view: View, wind: Wind, time: number, night: boolean, shows: number) {
      if (shows <= 0) return;
      this.ready(view, night);
      if (!sheet || !image) return;
      const { left, top, scale, width, height } = view;
      if (shows !== painted) {
        painted = shows;
        const most = STRENGTH[night ? "night" : "day"] * 255;
        for (let i = 0; i < strength.length; i++)
          image.data[i * 4 + 3] =
            strength[i] && most * strength[i] * smooth(clamp((shows * 1.08 - comes[i]) * 6));
        sheet.ctx.putImageData(image, 0, 0);
      }
      ctx.save();
      ctx.drawImage(sheet.canvas, -left / scale, -top / scale, width / scale, height / scale);
      ctx.restore();

      for (const { x, y, kind, size, comes } of tufts) {
        const grown = smooth(span(shows, comes, comes + 0.16));
        if (grown <= 0.01) continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.transform(1, 0, -0.1 * windAt(wind, x / 100, 0.6) - 0.05 * Math.sin(time * 1.5 + x * 0.02), 1, 0, 0);
        ctx.scale(size * (0.5 + 0.5 * grown), size * grown);
        ctx.globalAlpha *= Math.min(1, grown * 2);
        ctx.drawImage(pictures[kind], -TUFT.width / 2, 2 - TUFT.height, TUFT.width, TUFT.height);
        ctx.restore();
      }
    },
  };
}
