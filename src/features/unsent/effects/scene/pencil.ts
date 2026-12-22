import { clamp, mix } from "../math";
import type { Light } from "../sky";

export type Point = readonly [x: number, y: number];

export const TURN = Math.PI * 2;
export const GRAPHITE = "#3a393f";

/** The pencil line around a colour is a deeper shade of it, so nothing is hard black. */
export const deeper = (color: string, night = false) =>
  `rgb(${[1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) * (night ? 0.42 : 0.7) + (night ? 6 : 12))
    .map(Math.round)
    .join(" ")})`;

/** The same number for the same seed, so a drawing does not jump about. */
export const steady = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** A blank sheet to draw on, measured in CSS pixels. */
export function newSheet(width: number, height: number, ratio: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot draw");
  ctx.scale(ratio, ratio);
  return { canvas, ctx };
}

const TOOTH = 256;
let tooth: HTMLCanvasElement | null = null;

/** The tooth of the paper: where it is high, the pencil leaves no colour. */
function paper() {
  if (tooth) return tooth;
  const { canvas, ctx } = newSheet(TOOTH, TOOTH, 1);
  const image = ctx.createImageData(TOOTH, TOOTH);
  const noise = Float32Array.from({ length: TOOTH * TOOTH }, Math.random);
  const at = (x: number, y: number) =>
    noise[(y & (TOOTH - 1)) * TOOTH + (x & (TOOTH - 1))];
  for (let y = 0; y < TOOTH; y++)
    for (let x = 0; x < TOOTH; x++) {
      const around = at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1);
      const height = (at(x, y) * 2 + around) / 6;
      image.data[(y * TOOTH + x) * 4 + 3] = clamp((height - 0.5) * 4.2) * 255;
    }
  ctx.putImageData(image, 0, 0);
  return (tooth = canvas);
}

/**
 * Lets a little paper show through everything drawn so far. `view` keeps the
 * tooth of the paper on the drawing while the page moves in close.
 */
export function showPaper(
  ctx: CanvasRenderingContext2D,
  amount: number,
  view = { x: 0, y: 0, zoom: 1 },
) {
  const { width, height } = ctx.canvas;
  const { x, y, zoom } = view;
  ctx.save();
  ctx.setTransform(zoom, 0, 0, zoom, x, y);
  ctx.globalCompositeOperation = "destination-out";
  ctx.globalAlpha = amount;
  ctx.fillStyle = ctx.createPattern(paper(), "repeat")!;
  ctx.fillRect(-x / zoom, -y / zoom, width / zoom, height / zoom);
  ctx.restore();
}

/** A soft curve through points, the way a hand would join them. */
export function trace(
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
  closed = false,
) {
  const last = points.length - 1;
  const middle = (a: Point, b: Point): Point => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
  ];
  ctx.beginPath();
  if (closed) {
    ctx.moveTo(...middle(points[last], points[0]));
    points.forEach((point, i) =>
      ctx.quadraticCurveTo(...point, ...middle(point, points[(i + 1) % points.length])),
    );
    ctx.closePath();
    return;
  }
  ctx.moveTo(...points[0]);
  for (let i = 1; i < last; i++)
    ctx.quadraticCurveTo(
      ...points[i],
      ...(i === last - 1 ? points[last] : middle(points[i], points[i + 1])),
    );
  if (last === 1) ctx.lineTo(...points[1]);
}

export const ellipse = (x: number, y: number, rx: number, ry: number) =>
  Array.from({ length: 10 }, (_, i): Point => [
    x + Math.cos((i / 10) * TURN) * rx * 1.06,
    y + Math.sin((i / 10) * TURN) * ry * 1.06,
  ]);

export interface Style {
  night: boolean;
  /** Warms one side of a shape and shades the other. */
  light: Light | null;
  /** Only the outline of things, filled in. For their shadows. */
  plain?: boolean;
}

/** The side towards the light gets a little warmth, the far side a little shade. */
function shadeShape(
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
  { side, height }: Light,
) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const halfWide = (Math.max(...xs) - left) / 2;
  const halfTall = (Math.max(...ys) - top) / 2;
  if (Math.min(halfWide, halfTall) < 4.5) return;
  const x = left + halfWide;
  const y = top + halfTall;
  const toX = side * halfWide;
  const toY = -mix(0.34, 0.95, height) * halfTall;
  const shade = ctx.createLinearGradient(x + toX, y + toY, x - toX, y - toY);
  shade.addColorStop(0, "rgb(255 240 206 / 0.34)");
  shade.addColorStop(0.42, "rgb(255 240 206 / 0)");
  shade.addColorStop(0.5, "rgb(104 110 128 / 0)");
  shade.addColorStop(1, "rgb(104 110 128 / 0.17)");
  ctx.fillStyle = shade;
  ctx.fill();
}

/**
 * Pencil lines and flat colour, in the style of the hour. Each `redraw` shifts
 * the lines very slightly.
 */
export function createPencil(
  ctx: CanvasRenderingContext2D,
  style: Style = { night: false, light: null },
) {
  let version = 0;
  let seed = 0;
  const shaky = (rough: number) => ([x, y]: Point): Point => [
    x + (steady(++seed + version * 37) - 0.5) * 0.42 * rough,
    y + (steady(++seed + version * 53) - 0.5) * 0.42 * rough,
  ];

  return {
    ctx,
    style,
    edge: (color: string) => deeper(color, style.night),
    /** `from` keeps two drawings on one sheet from shaking alike. */
    redraw(next: number, from = 0) {
      version = next;
      seed = from;
    },
    line(
      points: readonly Point[],
      width: number,
      color: string,
      { closed = false, rough = 1 } = {},
    ) {
      ctx.strokeStyle = color;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.lineWidth = width * (style.night ? 0.82 : 0.7);
      ctx.globalAlpha = 0.95;
      trace(ctx, points.map(shaky(rough)), closed);
      ctx.stroke();
      ctx.globalAlpha = 1;
    },
    /** A filled shape with a pencil line around it. */
    shape(points: readonly Point[], color: string, width = 1.8, rough = 1) {
      trace(ctx, points, true);
      ctx.fillStyle = "#fff";
      ctx.fill();
      if (!style.plain) {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = color;
        ctx.fill();
        ctx.globalAlpha = 1;
        if (style.light) shadeShape(ctx, points, style.light);
      }
      this.line(points, width, this.edge(color), { closed: true, rough });
    },
    /** A thick rounded stroke with an outline, for a tail. */
    limb(points: readonly Point[], color: string, width: number, outline = 2.5) {
      ctx.lineCap = ctx.lineJoin = "round";
      trace(ctx, points);
      for (const [stroke, thickness, alpha] of [
        [this.edge(color), width + outline, 1],
        ["#fff", width, 1],
        [color, width, 0.9],
      ] as const) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = thickness;
        ctx.globalAlpha = alpha;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    /** A flat round spot, for an eye or a cheek. */
    dot(x: number, y: number, rx: number, ry: number, color: string, alpha = 1) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, TURN);
      ctx.fill();
      ctx.globalAlpha = 1;
    },
    /** Draws something leaning by `angle` around a point. */
    leaning(x: number, y: number, angle: number, draw: () => void) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.translate(-x, -y);
      draw();
      ctx.restore();
    },
  };
}

export type Pencil = ReturnType<typeof createPencil>;
