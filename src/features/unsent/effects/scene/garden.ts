import { between, clamp, smooth, span } from "../math";
import { type Life, pick, TURN } from "./life";
import type { Point } from "./pencil";
import { draw, type PictureName } from "./pictures";
import { at, distance, FLOWERS, insideEdge, nearness, TREE } from "./place";
import { windAt } from "./wind";

/** Seconds into the opening when the tree and the flowers start to grow. */
const LEAVES_GROW = 3.75;
const FLOWERS_GROW = 3.7;
/** Seconds until a petal on the ground has faded. */
const PETAL_RESTS = 5.5;

const SMALLER = 0.76;
const inTree = (x: number, y: number, z: number) =>
  at(TREE.x + x * SMALLER, (y + 0.5) * SMALLER, TREE.z + z * SMALLER);
/** The crown is a few round puffs that move by themselves, the nearest last. */
const PUFFS = [
  [0.02, 3.5, 0], [-0.6, 3.12, 0.08], [0.6, 3.14, -0.08], [-0.02, 2.98, 0.5],
  [0, 3.02, -0.5], [-0.92, 2.72, 0.05], [0.9, 2.74, 0.12],
]
  .map(([x, y, z], i) => ({
    i,
    name: `p0_${i}` as PictureName,
    x: x * SMALLER,
    lift: (y - 2.2) / 1.5,
    middle: inTree(x, y, z),
    near: z - x + y * 0.8,
  }))
  .sort((one, other) => one.near - other.near);
const FORK = inTree(0, 2, 0);

export interface Flower {
  i: number;
  x: number;
  near: number;
  foot: Point;
}
export const PLANTED: readonly Flower[] = FLOWERS.map((spot, i) => ({
  i,
  x: spot.x,
  near: nearness(spot),
  foot: at(spot.x, 0, spot.z),
})).sort((one, other) => one.near - other.near);

interface Petal {
  x: number;
  y: number;
  /** Where it comes to rest. */
  ground: number;
  falls: number;
  turn: number;
  size: number;
  wait: number;
  time: number;
  rests: number;
  pale: boolean;
}

export interface Garden {
  petals: Petal[];
  nextPetal: number;
  /** How much each flower still shakes from being touched. */
  touched: number[];
}

export const newGarden = (): Garden => ({
  petals: [],
  nextPetal: 2,
  touched: FLOWERS.map(() => 0),
});

/** How far something that grows from `from` seconds into the opening has come. */
export const grown = ({ opening }: Life, from: number, lasts: number) =>
  opening === null ? 1 : smooth(span(opening, from, from + lasts));

export function dropPetal({ petals }: Garden, wait = 0) {
  const [x, y] = pick(PUFFS).middle;
  petals.push({
    x: x + between(-38, 38),
    y: y + between(-15, 35),
    ground: at(0, 0, 0)[1] + between(60, 210),
    falls: between(14, 23),
    turn: Math.random() * TURN,
    size: between(0.8, 1.3),
    wait,
    time: 0,
    rests: 0,
    pale: Math.random() > 0.8,
  });
}

export function stepGarden(life: Life, dt: number) {
  const { garden, wind, cat } = life;
  if ((garden.nextPetal -= dt) < 0) {
    dropPetal(garden);
    garden.nextPetal = between(2.6, 5.6) / (1 + wind.gust * 3);
  }
  for (const petal of garden.petals) {
    if (petal.wait > 0) {
      petal.wait -= dt;
    } else if (petal.y < petal.ground) {
      petal.time += dt;
      petal.y += petal.falls * dt * (1 + 0.35 * Math.sin(petal.time * 2 + petal.turn));
      petal.x += dt * (4 + 22 * wind.gust + 3 * Math.sin(petal.time * 0.8 + petal.turn));
    } else {
      petal.time += dt * 0.02;
      petal.rests += dt;
    }
  }
  garden.petals = garden.petals.filter(({ rests }) => rests < PETAL_RESTS);

  const passing = cat.speed > 0.3;
  garden.touched = garden.touched.map((touched, i) =>
    passing && distance(FLOWERS[i], cat) < 0.28 ? 1 : touched * Math.exp(-dt * 2.2),
  );
}

export function drawCrown(ctx: CanvasRenderingContext2D, life: Life) {
  const { time, wind } = life;
  for (const { i, name, x, lift, middle } of PUFFS) {
    const open = grown(life, LEAVES_GROW + i * 0.17, 1.1);
    if (open <= 0) continue;
    const bend = windAt(wind, x);
    ctx.save();
    ctx.translate(FORK[0] + bend * 2.6 * (0.4 + lift), FORK[1]);
    ctx.rotate(0.018 * bend * (0.5 + lift * 0.5));
    ctx.translate(middle[0] - FORK[0], middle[1] - FORK[1]);
    ctx.rotate(0.014 * Math.sin(time * 1.25 + i * 1.9) * (1 + wind.gust * 1.6));
    const breath = 0.006 * Math.sin(time * 1.6 + i * 2.3);
    const size = 0.35 + 0.65 * open;
    ctx.globalAlpha *= Math.min(1, open * 2.2);
    ctx.scale((1 + breath) * size, (1 - breath) * size);
    ctx.translate(-middle[0], -middle[1]);
    draw(ctx, name);
    ctx.restore();
  }
}

export const flowerPicture = (i: number, night: boolean) =>
  `f${night ? "n" : "d"}${i}` as PictureName;

export function drawFlower(
  ctx: CanvasRenderingContext2D,
  life: Life,
  { i, x, foot }: Flower,
  night: boolean,
) {
  const { time, wind, garden } = life;
  const open = grown(life, FLOWERS_GROW + ((i * 7) % 22) * 0.07, 1);
  if (open <= 0) return;
  const bend = night
    ? 0.03 * Math.sin(time * 0.8 + i)
    : 0.055 * windAt(wind, x, 0.6) + 0.018 * Math.sin(time * 1.7 + i * 2.1);
  ctx.save();
  ctx.translate(...foot);
  ctx.globalAlpha *= Math.min(1, open * 2);
  ctx.scale(0.5 + 0.5 * open, open);
  ctx.rotate(bend + garden.touched[i] * 0.35 * Math.sin(time * 9));
  ctx.translate(-foot[0], -foot[1]);
  draw(ctx, flowerPicture(i, night));
  ctx.restore();
}

/** One petal around 0, 0. */
export function drawPetal(ctx: CanvasRenderingContext2D, fill: string, line: string) {
  ctx.beginPath();
  ctx.moveTo(-4.6, 0);
  ctx.bezierCurveTo(-3, -4, 3.2, -3.8, 4.6, -0.6);
  ctx.bezierCurveTo(3.4, 3.4, -2.6, 3.6, -4.6, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = line;
  ctx.stroke();
}

export function drawPetals(ctx: CanvasRenderingContext2D, { petals }: Garden) {
  for (const { x, y, turn, size, wait, time, rests, pale } of petals) {
    const alpha = clamp(time * 1.6) * (1 - Math.max(0, rests - 3) / 2.5) * insideEdge(x, y);
    if (alpha <= 0 || wait > 0) continue;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x + Math.sin(time * 1.3 + turn) * 9, y);
    ctx.rotate(Math.sin(time * 1.1 + turn) * 0.9 + turn);
    ctx.scale(size, size * (rests ? 0.6 : 0.55 + 0.45 * Math.abs(Math.cos(time * 1.6 + turn))));
    drawPetal(ctx, pale ? "#fbdcd6" : "#f9c3bf", "#b98683");
    ctx.restore();
  }
}
