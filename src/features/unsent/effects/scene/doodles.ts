import { between, clamp, smooth } from "../math";
import type { Point } from "./pencil";

/** Seconds a drawing takes to fade once its time is over. */
const FADES = 1.2;
const MOST = 9;
const HUES = ["#8fae90", "#93abc1", "#cf9a93", "#cbb079"];
const ROSE = "#cf9a93";

const round = (steps: number, at: (u: number) => Point) =>
  Array.from({ length: steps + 1 }, (_, i) => at(i / steps));
const TURN = Math.PI * 2;

/** Lines around 0, 0, in the order a hand would draw them. */
const HEART = [
  round(40, (u) => {
    const a = u * TURN;
    const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    return [8.64 * Math.sin(a) ** 3, -0.55 * y];
  }),
];
const SHAPES: Point[][][] = [
  // A flower
  [
    round(70, (u) => {
      const a = u * TURN - 1.5;
      const r = 6.5 + 4 * Math.cos(5 * a + 1);
      return [Math.cos(a) * r, Math.sin(a) * r - 3];
    }),
    round(14, (u) => [Math.cos(u * TURN) * 1.9, Math.sin(u * TURN) * 1.9 - 3]),
    round(10, (u) => [Math.sin(u * 2) * 2, 8 + u * 13]),
  ],
  // A star
  [round(5, (u) => [Math.cos((u * 2 - 0.25) * TURN) * 11, Math.sin((u * 2 - 0.25) * TURN) * 11])],
  // A leaf
  [
    round(30, (u) => {
      const a = u * TURN;
      return [Math.cos(a) * 11, Math.sin(a) * 4.5 * (1 - 0.45 * Math.cos(a))];
    }),
    round(8, (u) => [-15 + u * 22, Math.sin(u * 3) * -0.8]),
  ],
  // A smile
  [
    round(30, (u) => [Math.cos(u * TURN - 1.5) * 10, Math.sin(u * TURN - 1.5) * 10]),
    [[-3.5, -3], [-3.5, -1]],
    [[3.5, -3], [3.5, -1]],
    round(10, (u) => [Math.cos(0.5 + u * 2.15) * 5.5, Math.sin(0.5 + u * 2.15) * 5.5]),
  ],
  // A cloud
  [
    round(60, (u) => {
      const a = u * TURN + 2.6;
      const r = 1 + 0.13 * Math.abs(Math.sin(a * 2.5));
      return [Math.cos(a) * 13 * r, Math.sin(a) * 7 * r];
    }),
  ],
];

interface Doodle {
  x: number;
  y: number;
  lines: Point[][];
  hue: string;
  turn: number;
  size: number;
  /** How far it floats up, in pixels. */
  rise: number;
  /** Seconds to draw it, and to keep it. */
  draw: number;
  stay: number;
  time: number;
}

/** Small things that draw themselves where someone touches the paper. */
export function createDoodles() {
  let doodles: Doodle[] = [];
  let next = 0;
  const add = (doodle: Omit<Doodle, "time" | "turn">) => {
    doodles = [...doodles, { ...doodle, turn: between(-0.25, 0.25), time: 0 }].slice(-MOST);
  };

  return {
    get any() {
      return doodles.length > 0;
    },
    draw(x: number, y: number) {
      const lines = SHAPES[next++ % SHAPES.length];
      const hue = HUES[Math.floor(Math.random() * HUES.length)];
      add({ x, y, lines, hue, size: 1, rise: 0, draw: 0.75, stay: 4.5 });
    },
    heart(x: number, y: number) {
      add({ x, y, lines: HEART, hue: ROSE, size: 0.62, rise: 30, draw: 0.4, stay: 1.1 });
    },
    clear() {
      doodles = [];
    },
    paint(ctx: CanvasRenderingContext2D, dt: number) {
      for (const doodle of doodles) doodle.time += dt;
      doodles = doodles.filter(({ time, draw, stay }) => time < draw + stay + FADES);
      for (const { x, y, lines, hue, turn, size, rise, draw, stay, time } of doodles) {
        const points = lines.reduce((sum, line) => sum + line.length, 0);
        let left = Math.ceil(points * smooth(clamp(time / draw)));
        ctx.save();
        ctx.globalAlpha = 0.95 * (1 - smooth(clamp((time - draw - stay) / FADES)));
        ctx.translate(
          x + Math.sin(time * 2) * rise * 0.1,
          y - rise * (1 - Math.exp(-time * 0.9)),
        );
        ctx.rotate(turn);
        ctx.scale(size, size);
        ctx.strokeStyle = hue;
        ctx.lineWidth = 1.7 / Math.sqrt(size);
        ctx.lineCap = ctx.lineJoin = "round";
        for (const line of lines) {
          if (left < 2) break;
          ctx.beginPath();
          for (const point of line.slice(0, left)) ctx.lineTo(...point);
          ctx.stroke();
          left -= line.length;
        }
        ctx.restore();
      }
    },
  };
}
