import { mix, smooth } from "../math";
import type { Pose } from "./friends";
import { type Pencil, trace } from "./pencil";

const CREAM = { day: "#efd8ba", night: "#f0cf9e" };
const STRIPE = "#c0a07c";
const LASH = "#55545c";
const MOUTH = "#8a6f58";
const CHEEK = "#eeb9ae";
const NOSE = "#cf9a93";

export interface CatPose {
  /** How far the cat has turned to face us, from 0 to 1. Asleep, it opens one eye. */
  facing: number;
  /** Where the head points, from -1 to 1. */
  gaze: number;
  /** Where the eyes look, in units of the drawing. */
  eyes: readonly [x: number, y: number];
  wink: boolean;
  /** The ear moves for a moment. */
  flick: boolean;
}

/** Where a visitor lands. */
export const CAT_NOSE = { day: [265, 110.2], night: [247, 162] } as const;

/** It sits beside the bench by day, and sleeps there at night. */
export function drawCat(pencil: Pencil, pose: Pose) {
  if (pencil.style.night) drawAsleep(pencil, pose);
  else drawSitting(pencil, pose);
}

function drawSitting(pencil: Pencil, { time, still, lean, rest, cat }: Pose) {
  const { ctx } = pencil;
  const sway = (speed: number, amount: number, offset = 0) =>
    still ? 0 : Math.sin(time * speed + offset) * amount;
  const x = 264;
  const breath = sway(1.4, 0.7, 1);
  const tail = sway(0.85, 7) + sway(0.36, 5);
  pencil.limb(
    [[x + 15, 166], [x + 30, 170], [x + 37, 160], [x + 34 + tail * 0.4, 146], [x + 37 + tail, 133]],
    CREAM.day,
    7,
  );
  pencil.shape(
    [[x - 10, 126 + breath], [x - 19, 146], [x - 22, 170], [x - 12, 175], [x + 12, 175], [x + 22, 170], [x + 19, 146], [x + 10, 126 + breath], [x, 121 + breath]],
    CREAM.day,
  );

  const resting = smooth(rest);
  const angle =
    -mix(smooth(lean) * 0.16, 0.3, resting) +
    sway(0.42, 0.03) +
    cat.gaze * 0.09 * (1 - resting);
  pencil.leaning(x, 122 + breath, angle, () => {
    const ear = cat.flick ? 4 : 0;
    const head = [[x - 14, 121], [x - 17, 107], [x - 16, 96], [x - 15, 86 - ear], [x - 12, 87], [x - 6, 97], [x + 6, 97], [x + 12, 87], [x + 15, 86], [x + 16, 96], [x + 17, 107], [x + 14, 121], [x, 127]] as const;
    pencil.shape(head, CREAM.day);
    if (pencil.style.plain) return;

    // The stripes at the back slide away as the face comes round.
    const facing = smooth(cat.facing);
    ctx.save();
    trace(ctx, head, true);
    if (facing > 0) ctx.clip();
    const back = x + cat.gaze * 3 - 30 * facing;
    if (facing < 1)
      for (const dx of [-4, 0, 4])
        pencil.line([[back + dx, 100], [back + dx * 0.9, 105], [back + dx * 0.8, 109]], 1.8, STRIPE);
    if (facing > 0) drawFace(pencil, x + 30 * (1 - facing) + 1, cat);
    ctx.restore();
  });
}

function drawFace(pencil: Pencil, x: number, { eyes, wink, facing }: CatPose) {
  const closed = facing > 0.95 && wink;
  for (const dx of [-7, 7]) {
    const eye = x + dx;
    if (closed) {
      pencil.line([[eye - 2.5, 108], [eye, 109], [eye + 2.5, 108]], 1.6, LASH);
    } else {
      pencil.dot(eye + eyes[0], 107.5 + eyes[1], 1.8, 2.4, LASH);
      pencil.dot(eye + eyes[0] + 0.55, 106.7 + eyes[1], 0.55, 0.55, "#fff");
    }
    for (const y of [0, 2.6])
      pencil.line([[x + dx * 1.62, 110 + y], [x + dx * 2.12, 109 + y * 1.35]], 0.9, STRIPE);
  }
  for (const dx of [-10.5, 10.5]) pencil.dot(x + dx, 112.5, 2.9, 1.8, CHEEK, 0.55);
  pencil.dot(x, 112, 1.9, 1.3, NOSE);
  pencil.line([[x - 4, 114.5], [x - 2, 116.5], [x, 114]], 1.4, MOUTH);
  pencil.line([[x, 114], [x + 2, 116.5], [x + 4, 114.5]], 1.4, MOUTH);
}

/** Curled up on the ground with its tail round its nose. */
function drawAsleep(pencil: Pencil, { time, still, cat }: Pose) {
  const sway = (speed: number, amount: number) =>
    still ? 0 : Math.sin(time * speed) * amount;
  const breath = sway(1.05, 1.3);
  pencil.shape(
    [[240, 175], [235, 164], [240, 151 - breath * 0.4], [253, 141 - breath], [270, 137 - breath * 1.1], [287, 142 - breath], [299, 153 - breath * 0.5], [302, 166], [295, 175], [268, 177]],
    CREAM.night,
  );
  for (const [x, y] of [[272, 140], [280, 142.5], [287.5, 146.5]])
    pencil.line([[x, y - breath], [x + 2.4, y + 4.5 - breath], [x + 3, y + 9 - breath]], 1.7, STRIPE);
  pencil.limb([[297, 165], [299, 176], [284, 177.5], [268, 177], [258, 175.5]], CREAM.night, 6.5);

  const x = 247;
  pencil.leaning(x, 172, sway(1.05, 0.012) - 0.04, () => {
    const ear = cat.flick ? 3.5 : 0;
    pencil.shape(
      [[233, 170], [230, 160], [231, 151], [232, 140 - ear], [235, 141], [241, 149], [253, 149], [259, 141], [262, 140], [263, 151], [264, 160], [261, 170], [247, 176]],
      CREAM.night,
    );
    if (pencil.style.plain) return;
    for (const dx of [-3.6, 0, 3.6])
      pencil.line([[x + dx, 151.5], [x + dx * 0.85, 157]], 1.5, STRIPE);
    const awake = smooth(cat.facing);
    for (const dx of [-7.5, 7.5]) {
      const eye = x + dx;
      if (awake > 0.5 && dx < 0) pencil.dot(eye, 162.5, 1.7, 2.1 * awake, LASH);
      else pencil.line([[eye - 3, 161.8], [eye, 164.2], [eye + 3, 161.8]], 1.5, LASH);
      for (const y of [0, 2.6])
        pencil.line([[x + dx * 1.55, 165.5 + y], [x + dx * 2.05, 164.8 + y * 1.3]], 0.9, STRIPE);
    }
    for (const dx of [-10.5, 10.5]) pencil.dot(x + dx, 167.2, 2.8, 1.7, CHEEK, 0.55);
    pencil.dot(x, 166.4, 1.8, 1.25, NOSE);
    pencil.line([[x - 3.6, 168.4], [x - 1.8, 170.2], [x, 168.3]], 1.3, MOUTH);
    pencil.line([[x, 168.3], [x + 1.8, 170.2], [x + 3.6, 168.4]], 1.3, MOUTH);
  });
}
