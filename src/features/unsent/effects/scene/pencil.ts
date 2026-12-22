import { clamp } from "../math";

export type Point = readonly [x: number, y: number];

export const TURN = Math.PI * 2;
export const GRAPHITE = "#3a393f";

/** The pencil line around a colour is a deeper shade of it, so nothing is hard black. */
export const deeper = (color: string) =>
  `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * 0.7 + 12)).join(" ")})`;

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

/** Lets a little paper show through everything drawn so far. */
export function showPaper(ctx: CanvasRenderingContext2D, amount: number) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "destination-out";
  ctx.globalAlpha = amount;
  ctx.fillStyle = ctx.createPattern(paper(), "repeat")!;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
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

/** Pencil lines and flat colour. Each `redraw` shifts the lines very slightly. */
export function createPencil(ctx: CanvasRenderingContext2D) {
  let version = 0;
  let seed = 0;
  const shaky = ([x, y]: Point): Point => [
    x + (steady(++seed + version * 37) - 0.5) * 0.42,
    y + (steady(++seed + version * 53) - 0.5) * 0.42,
  ];

  return {
    redraw(next: number) {
      version = next;
      seed = 0;
    },
    line(points: readonly Point[], width: number, color: string, closed = false) {
      ctx.strokeStyle = color;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.lineWidth = width * 0.7;
      ctx.globalAlpha = 0.95;
      trace(ctx, points.map(shaky), closed);
      ctx.stroke();
      ctx.globalAlpha = 1;
    },
    /** A filled shape with a pencil line around it. */
    shape(points: readonly Point[], color: string, width = 1.8) {
      trace(ctx, points, true);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = color;
      ctx.fill();
      this.line(points, width, deeper(color), true);
    },
    /** A thick rounded stroke with an outline, for a tail. */
    limb(points: readonly Point[], color: string, width: number, outline: number) {
      ctx.lineCap = ctx.lineJoin = "round";
      trace(ctx, points);
      for (const [style, thickness, alpha] of [
        [deeper(color), width + outline, 1],
        ["#fff", width, 1],
        [color, width, 0.88],
      ] as const) {
        ctx.strokeStyle = style;
        ctx.lineWidth = thickness;
        ctx.globalAlpha = alpha;
        ctx.stroke();
      }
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
