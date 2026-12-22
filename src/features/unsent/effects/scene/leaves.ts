import { between, clamp, smooth } from "../math";
import { newSheet, showPaper } from "./pencil";

const SIZE = 24;
const KINDS: [color: string, edge: string][] = [
  ["#74a862", "#2f5a34"],
  ["#4e8a4b", "#2f5a34"],
  ["#9cc182", "#2f5a34"],
  ["#9cc182", "#2f5a34"],
  ["#e8b949", "#8a5a1e"],
];

export type Leaves = HTMLCanvasElement[];

/** Four green leaves and a golden one, drawn once and used again and again. */
export const drawLeaves = (): Leaves =>
  KINDS.map(([color, edge], i) => {
    const { canvas, ctx } = newSheet(SIZE, SIZE, 2);
    const long = 18;
    const wide = long * 0.27;
    const bend = (i * 0.12 - 0.2) * wide * 0.9;
    ctx.translate(3, SIZE / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(long * 0.22, -wide * 1.15, long * 0.68, bend - wide, long, bend * 0.6);
    ctx.bezierCurveTo(long * 0.66, wide * 0.9 + bend, long * 0.24, wide * 1.15, 0, 0);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineCap = "round";
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-long * 0.12, 0);
    ctx.quadraticCurveTo(long * 0.5, bend * 0.4, long * 0.88, bend * 0.55);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    showPaper(ctx, 0.35);
    return canvas;
  });

export function putLeaf(
  ctx: CanvasRenderingContext2D,
  leaf: HTMLCanvasElement,
  place: { x: number; y: number; angle: number; scale: number; tilt: number; alpha: number },
) {
  if (place.alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = place.alpha;
  ctx.translate(place.x, place.y);
  ctx.rotate(place.angle);
  ctx.scale(place.scale, place.scale * place.tilt);
  ctx.drawImage(leaf, -SIZE / 2, -SIZE / 2, SIZE, SIZE);
  ctx.restore();
}

/** One leaf that comes down from the tree by itself and rests a while. */
export function dropLeaf(leaves: Leaves, start: { x: number; y: number }) {
  const leaf = leaves[Math.floor(Math.random() * leaves.length)];
  const own = between(0, 6);
  const scale = between(0.7, 1.1);
  const deeper = between(4, 14);
  let { x, y } = start;
  let age = 0;
  let rest = 0;

  /** Returns false once the leaf has faded. */
  return (ctx: CanvasRenderingContext2D, time: number, dt: number, ground: number) => {
    age += dt;
    const falls = y < ground + deeper;
    if (falls) {
      y += dt * (14 + Math.sin(time * 1.7 + own) * 6);
      x += dt * (Math.sin(time * 1.1 + own) * 24 - 7);
    } else {
      rest += dt / 5;
    }
    if (rest >= 1) return false;
    putLeaf(ctx, leaf, {
      x,
      y,
      scale,
      alpha: 0.6 * (1 - smooth(rest)) * clamp(age * 1.5),
      angle: Math.sin(time * 1.7 + own) * (falls ? 0.9 : 0) + own,
      tilt: falls ? 0.55 + 0.45 * Math.abs(Math.cos(time * 1.2 + own)) : 0.6,
    });
    return true;
  };
}
