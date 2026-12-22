import { clamp, mix, smooth } from "../math";
import { drawCat, type CatPose } from "./cat";
import { ellipse, type Pencil } from "./pencil";

/** The size of the drawing, and where in it the feet are. */
export const FRIENDS = { width: 330, height: 190, feet: 172 };

/* Soft greens and blues, with nothing bright enough to pull the eye from the letter. */
const DAY = {
  sage: "#adc5ae",
  sky: "#c2d3e2",
  bow: "#dfaca6",
  darkHair: "#75757f",
  brownHair: "#b59b88",
  wood: "#dccdb9",
};
/* A little richer, because the dark takes some of it away. */
const NIGHT: typeof DAY = {
  sage: "#9fc0a3",
  sky: "#b4cbe2",
  bow: "#e59f99",
  darkHair: "#575664",
  brownHair: "#a8846a",
  wood: "#dcc7a8",
};
const SKIN = "#f6dfce";
const IRON = "#aeaca9";

export interface Pose {
  /** Seconds. Everything that sways follows it. */
  time: number;
  /** Heads lean together, from 0 to 1. */
  lean: number;
  /** One rests their head on the other's shoulder, from 0 to 1. */
  rest: number;
  /** How much the air moves the hair, from 0 to 1. */
  breeze: number;
  /** Nothing sways and nobody breathes. */
  still: boolean;
  /** Seconds since someone touched each of the friends. */
  touched: { left: number; right: number };
  cat: CatPose;
}

/** How far a head turns for the two seconds after a touch. */
const nod = (since: number, angle: number) =>
  since < 2 ? Math.sin((since / 2) * Math.PI) * angle : 0;

/** Two friends on a bench, seen from behind, and a cat beside them. */
export function drawFriends(pencil: Pencil, pose: Pose) {
  const { time, lean, rest, breeze, still, touched } = pose;
  const { ctx } = pencil;
  const color = pencil.style.night ? NIGHT : DAY;
  const sway = (speed: number, amount: number, offset = 0) =>
    still ? 0 : Math.sin(time * speed + offset) * amount;
  const near = smooth(lean);
  const resting = smooth(rest);

  pencil.redraw(still ? 0 : Math.floor(time * 0.8));

  const a = sway(1, 0.9);
  pencil.shape(
    [[74, 134], [73, 104], [79, 82 + a], [94, 72 + a], [104, 70 + a], [116, 72 + a], [130, 82 + a], [136, 104], [135, 134]],
    color.sage,
    1.9,
  );
  const b = sway(1.08, 0.9, 1.4);
  ctx.save();
  ctx.translate(-7 * resting, 1.5 * resting);
  pencil.leaning(167, 134, -0.05 * resting, () =>
    pencil.shape(
      [[140, 134], [139, 106], [144, 86 + b], [156, 77 + b], [166, 75 + b], [177, 77 + b], [190, 87 + b], [195, 106], [194, 134]],
      color.sky,
      1.9,
    ),
  );
  ctx.restore();

  const leftAngle =
    mix(near * 0.1, 0.15, resting) + sway(0.31, 0.014) + nod(touched.left, -0.13);
  pencil.leaning(104, 72, leftAngle, () => {
    ctx.fillStyle = SKIN;
    ctx.fillRect(97, 60, 14, 17);
    pencil.line([[96, 62], [96, 70], [95, 76]], 1.5, pencil.edge(SKIN));
    pencil.line([[112, 62], [112, 70], [113, 76]], 1.5, pencil.edge(SKIN));
    for (const x of [83, 125]) pencil.shape(ellipse(x, 49, 4, 6), SKIN, 1.5);
    pencil.shape(
      [[90, 65], [84, 52], [83, 37], [90, 24], [103, 18], [117, 22], [125, 35], [125, 50], [118, 65], [104, 69]],
      color.darkHair,
      1.9,
    );
    // The tuft springs back and forth after a touch.
    const { left } = touched;
    const tuft = left < 2.4 ? Math.sin(left * 17) * Math.exp(-left * 2.2) * 6 : 0;
    pencil.line(
      [[101, 19], [98 + tuft * 0.6, 12], [104 + tuft, 10 - Math.abs(tuft) * 0.4]],
      1.6,
      pencil.edge(color.darkHair),
    );
  });

  const rightAngle =
    mix(-near * 0.15, -0.36, resting) + sway(0.36, 0.014, 2) + nod(touched.right, 0.1);
  ctx.save();
  ctx.translate(-12 * resting, 3 * resting);
  pencil.leaning(162, 92, rightAngle, () => {
    const w = sway(0.8, 1.2) + breeze * sway(1.6, 2.5);
    pencil.shape(
      [[147, 94], [144, 80], [143, 62], [146, 42], [155, 29], [167, 25], [179, 29], [188, 42], [191, 62], [190, 80], [187 + w, 94], [178 + w, 100], [166 + w * 0.6, 97], [156, 100]],
      color.brownHair,
      1.9,
    );
    // The bow flutters like wings after a touch.
    const { right } = touched;
    const open =
      right < 2
        ? 1 - 0.62 * Math.abs(Math.sin(right * 9)) * (1 - smooth(clamp(right / 2)))
        : 1;
    const wing = (points: [number, number][]) =>
      pencil.shape(
        points.map(([x, y]) => [167 + (x - 167) * open, y - (1 - open) * 4]),
        color.bow,
        1.4,
      );
    wing([[166, 56], [153, 49], [151, 62], [166, 59]]);
    wing([[168, 56], [181, 49], [183, 62], [168, 59]]);
    pencil.line(ellipse(167, 57, 2.6, 3.2), 1.6, pencil.edge(color.bow), { closed: true });
  });
  ctx.restore();

  /* The bench is in front of them, because we sit behind it. */
  const plank = (left: number, right: number, top: number, bottom: number) =>
    pencil.shape(
      [[left, top], [left, top], [135, top - 1], [right, top], [right, top], [right, bottom], [right, bottom], [135, bottom - 1], [left, bottom], [left, bottom]],
      color.wood,
    );
  plank(44, 226, 102, 114);
  plank(36, 234, 136, 143);
  pencil.line([[52, 94], [52, 130], [49, FRIENDS.feet]], 3, IRON);
  pencil.line([[218, 94], [218, 130], [221, FRIENDS.feet]], 3, IRON);

  drawCat(pencil, pose);
}
