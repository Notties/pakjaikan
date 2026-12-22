import { clamp, mix, smooth, spring } from "../math";
import { type Pencil, type Point, TURN } from "./pencil";

/*
 * Everything here is in the units of the friends, whose feet are at 172. The
 * tree and the lamp stand to the left of the bench, around 0.
 */

/** How far the drawing reaches left of 0 and above it, and its size. */
export const GARDEN = { left: 150, above: 175, width: 530, height: 370 };
/** The middle of the whole picture: the tree or the lamp, the bench and the cat. */
export const MIDDLE = 108;
/** How far the tree and the lamp rise above the feet. */
export const RISES = { day: 330, night: 258 };
/** Where the lamp shines from. */
export const LAMP = [28, -50] as const;

export interface GardenPose {
  time: number;
  still: boolean;
  /** How much the air moves the leaves, from 0 to 1. */
  breeze: number;
  /** How far the leaves and the flowers have opened, from 0 to 1. */
  leaves: number;
  flowers: number;
}

const BARK = "#cdb9a1";
const BARK_LINE = "#a08d78";
const LEAF_LINE = "#8fae8d";
const STEM = "#9dbb9b";
const GRASS = "#b4cab1";
const PINK = "#ecc6c1";
const BLUE = "#c2d3e2";
const YELLOW = "#f0dcae";
const HEART = "#e9cf94";
const IRON = "#93a0b8";
const HOOD = "#7f8ca6";

const TRUNK: Point[] = [[-24, 174], [-13, 167], [-8, 146], [-7, 112], [-11, 80], [-22, 50], [-42, 18], [-56, -12], [-47, -15], [-32, 10], [-13, 34], [-9, 8], [-10, -34], [0, -34], [2, 6], [5, 36], [18, 16], [32, -10], [41, -6], [26, 24], [13, 52], [8, 80], [8, 112], [10, 144], [15, 166], [26, 174], [2, 171]];
/** Clouds of leaves, from the darkest at the back to the palest in front. */
const PUFFS = [
  { x: -78, y: -28, rx: 42, ry: 34, bumps: 9, own: 0.4, layer: 0 },
  { x: 52, y: -34, rx: 40, ry: 33, bumps: 9, own: 2.1, layer: 0 },
  { x: -14, y: -10, rx: 46, ry: 25, bumps: 9, own: 1.3, layer: 0 },
  { x: -50, y: -74, rx: 47, ry: 39, bumps: 10, own: 2.7, layer: 1 },
  { x: 34, y: -84, rx: 44, ry: 38, bumps: 10, own: 0.8, layer: 1 },
  { x: -8, y: -114, rx: 49, ry: 40, bumps: 11, own: 1.9, layer: 2 },
  { x: -14, y: -56, rx: 50, ry: 34, bumps: 11, own: 3.3, layer: 2 },
];
const GREENS = ["#aec6ac", "#bbd0b7", "#c9dbc3"];
/** Small marks on the leaves: x, y, and how they slope. */
const MARKS = [[-28, -124, 0.3], [-4, -134, -0.4], [16, -118, 0.5], [-62, -86, -0.2], [-44, -94, 0.4], [-78, -66, -0.5], [44, -98, 0.3], [60, -80, -0.3], [30, -72, 0.3], [-34, -60, 0.4], [-6, -66, -0.4], [14, -50, 0.5], [-92, -30, 0.3], [-70, -20, -0.4], [66, -34, 0.4], [46, -22, -0.2]];
const BLOSSOMS = [[-46, -68], [6, -104], [42, -62], [-22, -34], [-84, -42], [-16, -140], [62, -48], [18, -26], [-66, -104]];
const FLOWERS = [
  { x: -52, y: 178, tall: 17, color: PINK, size: 3.2 },
  { x: -41, y: 181, tall: 11, color: BLUE, size: 2.7 },
  { x: 34, y: 182, tall: 13, color: YELLOW, size: 2.8 },
  { x: 313, y: 178, tall: 19, color: BLUE, size: 3.3 },
  { x: 323, y: 181, tall: 12, color: PINK, size: 2.9 },
  { x: 332, y: 179, tall: 8, color: YELLOW, size: 2.5 },
  { x: 236, y: 183, tall: 9, color: PINK, size: 2.4 },
];
const TUFTS = [-52, -18, 18, 88, 150, 300, 342];

function drawBlossom({ ctx }: Pencil, x: number, y: number, size: number, color: string) {
  const spot = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TURN);
    ctx.fill();
  };
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * TURN - 1.3;
    spot(x + Math.cos(angle) * size * 0.95, y + Math.sin(angle) * size * 0.95, size * 0.78);
  }
  ctx.fillStyle = HEART;
  spot(x, y, size * 0.55);
}

/** An outline with soft bumps all the way round. */
const cloud = (
  { rx, ry, bumps, own }: (typeof PUFFS)[number],
  x: number,
  y: number,
  size: number,
) =>
  Array.from({ length: bumps * 7 }, (_, i): Point => {
    const angle = (i / (bumps * 7)) * TURN;
    const bump =
      1 +
      0.11 * Math.abs(Math.sin((angle * bumps) / 2 + own)) +
      0.035 * Math.sin(angle * 2 + own * 3);
    return [x + Math.cos(angle) * rx * bump * size, y + Math.sin(angle) * ry * bump * size];
  });

/** A tree tall enough to sit under, whose branches go up into the leaves. */
export function drawTree(pencil: Pencil, { time, still, breeze, leaves }: GardenPose) {
  const { ctx, style } = pencil;
  const sway = still ? 0 : Math.sin(time * 0.5) * 2.2 + breeze * Math.sin(time * 1.3) * 3;
  /** The top moves, and the foot stays where it is. */
  const lean = (y: number) => sway * clamp((170 - y) / 290) ** 1.4;
  const swayed = ([x, y]: Point): Point => [x + lean(y), y];

  pencil.shape(TRUNK.map(swayed), BARK, 1.7, 0.5);
  if (!style.plain)
    for (const mark of [
      [[1, 158], [-1, 136], [1, 118]],
      [[-3, 100], [-3, 84], [-5, 70]],
      [[5, 92], [4, 80]],
    ] as Point[][])
      pencil.line(mark.map(swayed), 1, BARK_LINE, { rough: 0.5 });
  if (leaves <= 0.01) return;

  PUFFS.forEach((puff, i) => {
    const size = spring(leaves * 1.75 - puff.layer * 0.22 - i * 0.035);
    if (size <= 0) return;
    const out = Math.min(1, size);
    const y = mix(20, puff.y, out);
    const x = mix(-4, puff.x, out) + lean(y);
    pencil.shape(cloud(puff, x, y, size), GREENS[puff.layer], puff.layer === 2 ? 1.5 : 1.3, 0.3);
  });
  if (style.plain) return;

  const drawn = smooth(clamp(leaves * 2 - 1));
  ctx.strokeStyle = LEAF_LINE;
  ctx.lineCap = "round";
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = drawn * 0.75;
  for (const [mark, y, slope] of MARKS) {
    const x = mark + lean(y);
    ctx.beginPath();
    ctx.moveTo(x - 3.5, y + slope * 4);
    ctx.quadraticCurveTo(x, y - 3.5, x + 3.5, y - slope * 3);
    ctx.stroke();
  }
  BLOSSOMS.forEach(([x, y], i) => {
    const size = spring(leaves * 2.4 - 1.1 - i * 0.05);
    if (size > 0) drawBlossom(pencil, x + lean(y), y, 2.6 * size, PINK);
  });
  ctx.globalAlpha = 1;
}

/** At night a street lamp stands there instead, and leans over the bench. */
export function drawLampPost(pencil: Pencil) {
  const [x, y] = LAMP;
  pencil.limb([[-20.5, -36], [-20.5, -62], [-8, -80], [12, -82], [25, -74], [28, -62]], IRON, 3.8, 2.2);
  pencil.shape([[-24.5, 166], [-23.5, 60], [-23, -34], [-23, -40], [-18, -40], [-18, -34], [-17.5, 60], [-16.5, 166]], IRON, 1.6);
  for (const ring of [22, 118])
    pencil.shape(
      [[-26, ring - 3], [-26, ring - 3], [-15, ring - 3], [-15, ring - 3], [-15, ring + 3], [-15, ring + 3], [-26, ring + 3], [-26, ring + 3]],
      IRON,
      1.4,
    );
  pencil.shape([[-35, 175], [-34, 168], [-28, 163], [-27, 155], [-14, 155], [-13, 163], [-7, 168], [-6, 175], [-6, 175], [-35, 175]], IRON, 1.6);
  if (!pencil.style.plain) pencil.dot(x, y + 1, 8.5, 5.5, "#fff1c8");
  pencil.shape([[14, -49], [14, -49], [17, -58], [23, -64], [33, -64], [39, -58], [42, -49], [42, -49]], HOOD, 1.6);
}

/** A breath of green under everything, so nobody floats. */
function drawLawn({ ctx }: Pencil) {
  ctx.save();
  ctx.translate(118, 177);
  ctx.scale(250, 14);
  const green = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  green.addColorStop(0, "#cfdfca");
  green.addColorStop(0.55, "#dbe7d7cc");
  green.addColorStop(1, "#e6efe300");
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = green;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TURN);
  ctx.fill();
  ctx.restore();
}

function drawFlowers(pencil: Pencil, { time, still, flowers }: GardenPose) {
  const { ctx } = pencil;
  const sway = (amount: number, own: number) =>
    still ? 0 : Math.sin(time * 0.9 + own) * amount;
  ctx.lineCap = "round";
  FLOWERS.forEach(({ x, y, tall, color, size }, i) => {
    const open = spring(flowers * 2.1 - i * 0.16);
    if (open <= 0) return;
    const side = i % 2 ? 1 : -1;
    const topX = x + sway(1.3, i);
    const topY = y - tall * open;
    ctx.strokeStyle = STEM;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + side * 2, y - tall * open * 0.5, topX, topY);
    if (tall > 10) {
      ctx.moveTo(x, y - 1);
      ctx.quadraticCurveTo(
        x - side * 4 * open, y - tall * 0.3 * open,
        x - side * 6 * open, y - tall * 0.5 * open,
      );
    }
    ctx.stroke();
    drawBlossom(pencil, topX, topY, size * open, color);
  });

  ctx.strokeStyle = GRASS;
  ctx.lineWidth = 1.3;
  ctx.globalAlpha = 0.9;
  TUFTS.forEach((x, i) => {
    const grown = clamp(flowers * 2 - i * 0.12);
    if (grown <= 0) return;
    ctx.beginPath();
    for (const dx of [-3, 0, 3.5]) {
      ctx.moveTo(x + dx * 0.4, 180);
      ctx.quadraticCurveTo(
        x + dx * 0.5, 176,
        x + dx + sway(0.6, i), 180 - (dx ? 6 : 9) * grown,
      );
    }
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

/** Everything that stands around the bench. */
export function drawGarden(pencil: Pencil, pose: GardenPose) {
  pencil.redraw(pose.still ? 0 : Math.floor(pose.time * 0.8), 5000);
  if (pencil.style.night) {
    drawLampPost(pencil);
  } else {
    drawLawn(pencil);
    drawTree(pencil, pose);
  }
  drawFlowers(pencil, pose);
}
