import { clamp, mix, smooth, span } from "../math";
import { drawPetal, flowerPicture, PLANTED } from "./garden";
import { arrivesAt, createGrass } from "./grass";
import { type Life, TURN } from "./life";
import { drawLight } from "./night";
import { newSheet, type Point, steady } from "./pencil";
import { draw } from "./pictures";
import { fromBench, groundAt, isBlocked, nearness } from "./place";
import { windAt } from "./wind";

/** Seconds until every flower and petal has gone after the letter. */
const LEAVES = 5.2;
/** Seconds the meadow takes to open when a tap let the letter go. */
const CATCHES_UP = 1.8;
const MOST = 360;
/** The rows of the drawing that they grow in. */
const FAR = 418;
const NEAR = 742;
/** Units of ground across for each flower. */
const EACH = 9;

const PETALS: [fill: string, line: string][] = [
  ["#f9c3bf", "#b98683"],
  ["#fbdb82", "#b99a55"],
  ["#c6d6f2", "#8b9dc2"],
  ["#fbdcd6", "#b98683"],
];

/** Where the drawing is on the page, in CSS pixels. */
export interface View {
  left: number;
  top: number;
  scale: number;
  width: number;
  height: number;
}

interface Wild {
  /** Across the page from 0 to 1, and its place in the row. */
  place: number;
  py: number;
  kind: number;
  a: number;
  b: number;
}

const WILD: readonly Wild[] = Array.from({ length: MOST }, (_, i) => ({
  place: (i * 0.61803) % 1,
  py: mix(FAR, NEAR, steady(i * 9.1 + 9)),
  kind: Math.floor(steady(i * 3.9 + 5) * PLANTED.length),
  a: steady(i * 2.3 + 6),
  b: steady(i * 6.7 + 7),
}));

const RISING = Array.from({ length: 64 }, (_, i) => ({
  a: steady(i * 2.3 + 8),
  b: steady(i * 6.7 + 9),
  c: steady(i * 9.1 + 11),
}));

const footOf = new Map(PLANTED.map(({ i, foot }) => [i, foot]));

interface Grown {
  x: number;
  y: number;
  kind: number;
  foot: Point;
  size: number;
  /** When it opens, as a share of the hold. */
  comes: number;
  /** Behind the bench or the tree, or how near it is to us. */
  behind: boolean;
  near: number;
}

/** Works out where they grow on a page of this size, those in front last. */
function plant(view: View): Grown[] {
  const { left, scale, width } = view;
  const from = -left / scale - 20;
  const across = width / scale + 40;
  const many = Math.min(MOST, Math.round(across / EACH));
  return WILD.slice(0, many)
    .map(({ place, py, kind, a, b }) => {
      const x = from + place * across;
      const spot = groundAt(x, py);
      const { out } = fromBench(spot);
      return {
        x, y: py, kind,
        foot: footOf.get(kind)!,
        size: 0.85 + b * 0.55,
        // Once the grass is there.
        comes: Math.min(0.74, 0.1 + arrivesAt(view, x, py) + a * 0.24),
        behind: x < 330 ? nearness(spot) < 1.6 : out < 0.5,
        near: nearness(spot),
        hidden: isBlocked(spot),
      };
    })
    .filter(({ hidden }) => !hidden)
    .sort((one, other) => one.y - other.y);
}

/** By night, every other petal is a small light. */
const GLOW = 10;
function drawGlow() {
  const { canvas, ctx } = newSheet(GLOW * 2, GLOW * 2, 4);
  drawLight(ctx, GLOW, GLOW, GLOW, 1, "255 236 170");
  return canvas;
}

/**
 * The grass spreads from the bench over the page as the button is held.
 * Flowers open in it and their petals rise past the words. It all draws back
 * when the button is lifted early, and leaves with the letter when it goes.
 */
export function createMeadow() {
  const grass = createGrass();
  let glow: HTMLCanvasElement | null = null;
  let open = 0;
  /** Runs a little faster the longer the button is held. */
  let time = 0;
  /** Seconds since the letter went, or null before that. */
  let gone: number | null = null;
  let field: Grown[] = [];
  let planted = "";

  /** How much there is to see, from 0 to 1. */
  const showing = () => open * (1 - smooth(span(gone ?? 0, 1.4, 4.2)));

  return {
    get any() {
      return open > 0 || gone !== null;
    },
    /** The letter goes, however far the flowers have come. */
    leave() {
      gone = 0;
    },
    step(held: number, dt: number) {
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
      time += dt * (0.55 + open * 1.15);
    },
    ready: grass.ready,
    /** Under everything else, in the units of the drawing. */
    drawGrass(ctx: CanvasRenderingContext2D, view: View, { wind }: Life, night: boolean) {
      grass.draw(ctx, view, wind, time, night, showing());
    },
    /** In the units of the drawing: those behind the bench, or those in front of it. */
    drawFlowers(
      ctx: CanvasRenderingContext2D,
      view: View,
      { wind }: Life,
      night: boolean,
      wanted: (flower: Grown) => boolean,
    ) {
      const shows = showing();
      if (shows <= 0) return;
      const key = [view.left, view.scale, view.width].join();
      if (key !== planted) {
        planted = key;
        field = plant(view);
      }
      for (const flower of field) {
        const grown = smooth(span(shows, flower.comes, flower.comes + 0.26));
        if (grown <= 0.01 || !wanted(flower)) continue;
        const { x, y, foot, kind, size } = flower;
        const sway = 0.05 * windAt(wind, x / 100, 0.6) + 0.04 * Math.sin(time * 1.4 + x * 0.02);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(sway);
        ctx.scale(size * (0.4 + 0.6 * grown), size * grown);
        ctx.globalAlpha *= Math.min(1, grown * 2.5);
        ctx.translate(-foot[0], -foot[1]);
        draw(ctx, flowerPicture(kind, night));
        ctx.restore();
      }
    },
    /** In CSS pixels, over everything. */
    drawPetals(ctx: CanvasRenderingContext2D, { top, scale, width, height }: View, night: boolean) {
      if (open <= 0) return;
      const since = gone ?? 0;
      for (const [i, { a, b, c }] of RISING.entries()) {
        const here = smooth(span(open, 0.3 + a * 0.45, 0.5 + a * 0.45));
        if (here <= 0) continue;
        const start = top + mix(FAR, NEAR, b) * scale - 14;
        const along = (time * (0.13 + b * 0.06) + c) % 1;
        const age = clamp(since / (LEAVES * (0.6 + a * 0.35)));
        const away = age * age;
        const x =
          a * width +
          Math.sin(along * 5 + i) * 34 +
          (0.5 - a) * width * along * 0.35 +
          away * width * (0.2 + b * 0.4);
        const y = start - along * Math.max(0, start - height * 0.12) - away * height * 0.6;
        const alpha = here * Math.sin(Math.PI * along) * (1 - smooth(span(age, 0.6, 1)));
        if (alpha <= 0.01) continue;
        ctx.save();
        ctx.globalAlpha *= alpha * 0.95;
        if (night && i % 2) {
          const size = 6 + b * 6;
          glow ??= drawGlow();
          ctx.drawImage(glow, x - size, y - size, size * 2, size * 2);
        } else {
          const size = 0.9 + b * 0.45;
          ctx.translate(x, y);
          ctx.rotate(time * (0.8 + b) + (i * TURN) / 7);
          ctx.scale(size, size * (0.35 + 0.65 * Math.abs(Math.cos(time * 1.3 + i))));
          drawPetal(ctx, ...PETALS[i % PETALS.length]);
        }
        ctx.restore();
      }
    },
  };
}

export type Meadow = ReturnType<typeof createMeadow>;
