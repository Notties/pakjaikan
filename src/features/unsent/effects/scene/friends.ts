import { smooth } from "../math";
import { ellipse, type Pencil, type Point, showPaper } from "./pencil";

/** The size of the drawing, and where in it the feet and the middle are. */
export const FRIENDS = { width: 330, height: 190, feet: 172, middle: 172 };

const CORAL = "#e4694e";
const MUSTARD = "#f0bf57";
const SKIN = "#f3c9a8";
const DARK_HAIR = "#4a484f";
const BROWN_HAIR = "#a86a42";
const WOOD = "#c08d5f";
const GINGER = "#f0994f";
const GINGER_DARK = "#b9601f";

export interface Pose {
  /** Seconds. Everything that sways follows it. */
  time: number;
  /** Heads lean together, from 0 to 1. */
  lean: number;
  /** An arm goes round, from 0 to 1. */
  hug: number;
  /** How much the air moves the hair, from 0 to 1. */
  breeze: number;
  /** Nothing sways and nobody breathes. */
  still: boolean;
}

/** The first part of a line, for a stroke that is still being drawn. */
function partOf(points: readonly Point[], amount: number): Point[] {
  const reach = amount * (points.length - 1);
  const whole = Math.min(points.length - 2, Math.floor(reach));
  const [x, y] = points[whole];
  const [nextX, nextY] = points[whole + 1];
  const rest = reach - whole;
  return [
    ...points.slice(0, whole + 1),
    [x + (nextX - x) * rest, y + (nextY - y) * rest],
  ];
}

/** Two friends on a bench, seen from behind, and a cat beside them. */
export function drawFriends(
  ctx: CanvasRenderingContext2D,
  pencil: Pencil,
  { time, lean, hug, breeze, still }: Pose,
) {
  const sway = (speed: number, amount: number, offset = 0) =>
    still ? 0 : Math.sin(time * speed + offset) * amount;
  const { shape, line, limb, leaning } = pencil;
  const outlined = shape.bind(pencil);

  ctx.clearRect(0, 0, FRIENDS.width, FRIENDS.height);
  pencil.redraw(still ? 0 : Math.floor(time * 1.8));

  const a = sway(1, 0.9);
  outlined(
    [[74, 134], [73, 104], [79, 82 + a], [94, 72 + a], [104, 70 + a], [116, 72 + a], [130, 82 + a], [136, 104], [135, 134]],
    CORAL,
    1.9,
  );
  const b = sway(1.08, 0.9, 1.4);
  outlined(
    [[140, 134], [139, 106], [144, 86 + b], [156, 77 + b], [166, 75 + b], [177, 77 + b], [190, 87 + b], [195, 106], [194, 134]],
    MUSTARD,
    1.9,
  );

  if (hug > 0.02) {
    const arm = partOf(
      [[122, 86], [134, 91], [150, 95], [168, 95], [182, 91], [188, 96]],
      smooth(hug),
    );
    limb(arm, CORAL, 13.8, 3.2);
    const [x, y] = arm[arm.length - 1];
    outlined(ellipse(x + 5, y + 1, 5.5, 5.5), SKIN, 1.8);
  }

  leaning(104, 72, lean * 0.1 + sway(0.31, 0.014), () => {
    ctx.fillStyle = SKIN;
    ctx.fillRect(97, 60, 14, 17);
    line([[96, 62], [96, 70], [95, 76]], 1.5);
    line([[112, 62], [112, 70], [113, 76]], 1.5);
    for (const x of [83, 125]) outlined(ellipse(x, 49, 4, 6), SKIN, 1.5);
    outlined(
      [[90, 65], [84, 52], [83, 37], [90, 24], [103, 18], [117, 22], [125, 35], [125, 50], [118, 65], [104, 69]],
      DARK_HAIR,
      1.9,
    );
    line([[101, 19], [98, 12], [104, 10]], 1.6);
  });

  leaning(166, 78, -lean * 0.15 + sway(0.36, 0.014, 2), () => {
    const w = sway(0.8, 1.2) + breeze * sway(1.6, 2.5);
    outlined(
      [[147, 94], [144, 80], [143, 62], [146, 42], [155, 29], [167, 25], [179, 29], [188, 42], [191, 62], [190, 80], [187 + w, 94], [178 + w, 100], [166 + w * 0.6, 97], [156, 100]],
      BROWN_HAIR,
      1.9,
    );
    outlined([[166, 56], [153, 49], [151, 62], [166, 59]], CORAL, 1.4);
    outlined([[168, 56], [181, 49], [183, 62], [168, 59]], CORAL, 1.4);
    line(ellipse(167, 57, 2.6, 3.2), 1.6, undefined, true);
  });

  /* The bench is in front of them, because we sit behind it. */
  const plank = (left: number, right: number, top: number, bottom: number) =>
    outlined(
      [[left, top], [left, top], [135, top - 1], [right, top], [right, top], [right, bottom], [right, bottom], [135, bottom - 1], [left, bottom], [left, bottom]],
      WOOD,
    );
  plank(44, 226, 102, 114);
  plank(36, 234, 136, 143);
  line([[52, 94], [52, 130], [49, FRIENDS.feet]], 3, "#6b6a71");
  line([[218, 94], [218, 130], [221, FRIENDS.feet]], 3, "#6b6a71");

  const cat = 264;
  const c = sway(1.4, 0.7, 1);
  const tail = sway(0.85, 7) + sway(0.36, 5);
  limb(
    [[cat + 15, 166], [cat + 30, 170], [cat + 37, 160], [cat + 34 + tail * 0.4, 146], [cat + 37 + tail, 133]],
    GINGER,
    7,
    3,
  );
  outlined(
    [[cat - 10, 126 + c], [cat - 19, 146], [cat - 22, 170], [cat - 12, 175], [cat + 12, 175], [cat + 22, 170], [cat + 19, 146], [cat + 10, 126 + c], [cat, 121 + c]],
    GINGER,
  );
  const twitch = !still && time % 7.3 < 0.3 ? 4 : 0;
  leaning(cat, 122 + c, -lean * 0.16 + sway(0.42, 0.03), () => {
    outlined(
      [[cat - 14, 121], [cat - 17, 107], [cat - 16, 96], [cat - 15, 86 - twitch], [cat - 12, 87], [cat - 6, 97], [cat + 6, 97], [cat + 12, 87], [cat + 15, 86], [cat + 16, 96], [cat + 17, 107], [cat + 14, 121], [cat, 127]],
      GINGER,
    );
    for (const x of [-4, 0, 4])
      line([[cat + x, 100], [cat + x * 0.9, 105], [cat + x * 0.8, 109]], 1.8, GINGER_DARK);
  });

  showPaper(ctx, 0.16);
}
