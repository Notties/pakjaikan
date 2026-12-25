import { clamp } from "../math";

export type Point = readonly [x: number, y: number];

export const GRAPHITE = "#3a393f";

/** The pencil line around a colour is a deeper shade of it, so nothing is hard black. */
const deeper = (color: string, night: boolean) =>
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

/** Lets a little paper show through everything drawn so far. */
export function showPaper(ctx: CanvasRenderingContext2D, amount: number) {
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.resetTransform();
  ctx.globalCompositeOperation = "destination-out";
  ctx.globalAlpha = amount;
  ctx.fillStyle = ctx.createPattern(paper(), "repeat")!;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

/** A soft closed curve through points, the way a hand would join them. */
function trace(ctx: CanvasRenderingContext2D, points: readonly Point[]) {
  const middle = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  ctx.beginPath();
  ctx.moveTo(...middle(points[points.length - 1], points[0]));
  points.forEach((point, i) =>
    ctx.quadraticCurveTo(...point, ...middle(point, points[(i + 1) % points.length])),
  );
  ctx.closePath();
}

/** Flat shapes with a slightly shaky pencil line around them. */
export function createPencil(ctx: CanvasRenderingContext2D, night: boolean) {
  let seed = 0;
  const shaky = ([x, y]: Point): Point => [
    x + (steady(++seed) - 0.5) * 0.42,
    y + (steady(++seed) - 0.5) * 0.42,
  ];
  return {
    shape(points: readonly Point[], color: string, width: number) {
      trace(ctx, points);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = color;
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = deeper(color, night);
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.lineWidth = width * (night ? 0.82 : 0.7);
      trace(ctx, points.map(shaky));
      ctx.stroke();
      ctx.globalAlpha = 1;
    },
  };
}
