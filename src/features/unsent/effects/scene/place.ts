import { between, clamp } from "../math";
import type { Point } from "./pencil";

/*
 * The scene is a small patch of ground, seen from above at an angle. Places on
 * it are x to the right, y up and z towards us. `at` says where they are in the
 * drawing, which is measured in units of its own.
 */

/** The whole drawing, and the rows of it that have to stay clear of the words. */
export const WIDTH = 1012;
export const HEADS = 225;
export const GROUND = 715;

export interface Spot {
  x: number;
  z: number;
}

const ACROSS = 105.11;
const DEEP = 52.555;
const UP = 128.73;

export const at = (x: number, y: number, z: number): Point => [
  522.5 + ACROSS * (x + z - 0.17),
  331.5 - DEEP * (x - z - 0.07) - UP * (y - 1.52),
];

/** The place on the ground that is drawn at `px`, `py`. */
export const groundAt = (px: number, py: number): Spot => {
  const sum = (px - 522.5) / ACROSS + 0.17;
  const difference = 0.07 - (py - 331.5 - UP * 1.52) / DEEP;
  return { x: (sum + difference) / 2, z: (sum - difference) / 2 };
};

/** What has more of this stands in front. */
export const nearness = ({ x, z }: Spot) => z - x;

/** Things fade out before they reach the edge of the drawing. */
export const insideEdge = (px: number, py: number) =>
  clamp(Math.min(px, WIDTH - px, py + 40) / 60);

export const TREE: Spot = { x: -2.5, z: -0.9 };
export const BULB = at(-1.604, 2.72, -0.502);
/** Where the cat sleeps at night, and where it is when the page opens. */
export const CAT_HOME: Spot = { x: 1.86, z: 1.02 };
/** A place on the back of the bench for a small bird. */
export const PERCH: Spot & { y: number } = { x: 1.22, y: 0.99, z: 0.658 };

export const FLOWERS: readonly Spot[] = [
  [-2.776, 0.044], [-2.43, 0.076], [-2.133, 0.229], [-1.718, 0.476], [-1.403, 0.118],
  [1.624, 1.979], [1.717, 1.887], [1.851, 2.331], [2.043, 2.266], [2.17, 1.934],
  [2.251, 2.169], [-1.35, 1.75], [0.35, 2.62], [-0.75, 1.2], [-0.2, 1.55],
  [0.55, 1.35], [0.95, 1.75], [-1.7, 1.2], [-0.55, 2.35], [0.9, 2.55],
  [2.55, 1.05], [-2.6, 1.1],
].map(([x, z]) => ({ x, z }));
/** Those a butterfly or a cat can get to. */
export const EASY_FLOWERS = 13;

/* The bench stands at a slight angle: along it, and out from it. */
const TURNED = { cos: 0.9638, sin: 0.2667, x: 0.25 };
export const fromBench = ({ x, z }: Spot) => ({
  along: (x - TURNED.x) * TURNED.cos + z * TURNED.sin + TURNED.x,
  out: -(x - TURNED.x) * TURNED.sin + z * TURNED.cos,
});
const besideBench = (along: number, out: number): Spot => ({
  x: (along - TURNED.x) * TURNED.cos - out * TURNED.sin + TURNED.x,
  z: (along - TURNED.x) * TURNED.sin + out * TURNED.cos,
});

export const distance = (one: Spot, other: Spot) =>
  Math.hypot(one.x - other.x, one.z - other.z);

/** The bench and the tree are in the way of small feet. */
export function isBlocked(spot: Spot) {
  const { along, out } = fromBench(spot);
  return (along > -1.6 && along < 1.78 && out < 0.98) || distance(spot, TREE) < 0.6;
}

/** Somewhere a cat can sit without covering the friends. */
export function isRoomy(spot: Spot) {
  const { along, out } = fromBench(spot);
  const [px, py] = at(spot.x, 0, spot.z);
  return (
    !isBlocked(spot) &&
    (out > 1.1 || along > 1.85) &&
    px > 150 && px < 905 && py > 470 && py < 690
  );
}

/** How far off the grass a place is, in the units of the drawing. */
export function offGrass(spot: Spot) {
  const [px, py] = at(spot.x, 0, spot.z);
  return Math.max(110 - px, px - 925, 455 - py, py - 712, 0);
}

export function findSpot(from: Spot, nearest = 0.7, farthest = 9): Spot {
  for (let i = 0; i < 200; i++) {
    const spot = { x: between(-2.4, 2.6), z: between(-0.2, 3.2) };
    const away = distance(spot, from);
    if (
      away > nearest && away < farthest && isRoomy(spot) &&
      !FLOWERS.some((flower) => distance(flower, spot) < 0.24)
    )
      return spot;
  }
  return CAT_HOME;
}

/** The way there, round the end of the bench if it has to be. */
export function findRoute(from: Spot, to: Spot): Spot[] {
  for (let i = 1; i < 20; i++) {
    const step = {
      x: from.x + ((to.x - from.x) * i) / 20,
      z: from.z + ((to.z - from.z) * i) / 20,
    };
    if (isBlocked(step)) return [besideBench(1.98, 1.25), to];
  }
  return [to];
}
