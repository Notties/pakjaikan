import { mix, smooth } from "../math";
import { deeper, ellipse, type Pencil, showPaper } from "./pencil";

/** The size of the drawing, and where in it the feet and the middle are. */
export const FRIENDS = { width: 330, height: 190, feet: 172, middle: 172 };

/* Soft greens and blues, with nothing bright enough to pull the eye from the letter. */
const SAGE = "#adc5ae";
const SKY = "#c2d3e2";
const BOW = "#dfaca6";
const SKIN = "#f6dfce";
const DARK_HAIR = "#75757f";
const BROWN_HAIR = "#b59b88";
const WOOD = "#dccdb9";
const IRON = "#aeaca9";
const CREAM = "#efd8ba";
const CREAM_DARK = "#c0a07c";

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
}

/** Two friends on a bench, seen from behind, and a cat beside them. */
export function drawFriends(
  ctx: CanvasRenderingContext2D,
  pencil: Pencil,
  { time, lean, rest, breeze, still }: Pose,
) {
  const sway = (speed: number, amount: number, offset = 0) =>
    still ? 0 : Math.sin(time * speed + offset) * amount;
  const { shape, line, limb, leaning } = pencil;
  const outlined = shape.bind(pencil);
  const near = smooth(lean);
  const resting = smooth(rest);

  ctx.clearRect(0, 0, FRIENDS.width, FRIENDS.height);
  pencil.redraw(still ? 0 : Math.floor(time * 0.8));

  const a = sway(1, 0.9);
  outlined(
    [[74, 134], [73, 104], [79, 82 + a], [94, 72 + a], [104, 70 + a], [116, 72 + a], [130, 82 + a], [136, 104], [135, 134]],
    SAGE,
    1.9,
  );
  const b = sway(1.08, 0.9, 1.4);
  ctx.save();
  ctx.translate(-7 * resting, 1.5 * resting);
  leaning(167, 134, -0.05 * resting, () =>
    outlined(
      [[140, 134], [139, 106], [144, 86 + b], [156, 77 + b], [166, 75 + b], [177, 77 + b], [190, 87 + b], [195, 106], [194, 134]],
      SKY,
      1.9,
    ),
  );
  ctx.restore();

  leaning(104, 72, mix(near * 0.1, 0.15, resting) + sway(0.31, 0.014), () => {
    ctx.fillStyle = SKIN;
    ctx.fillRect(97, 60, 14, 17);
    line([[96, 62], [96, 70], [95, 76]], 1.5, deeper(SKIN));
    line([[112, 62], [112, 70], [113, 76]], 1.5, deeper(SKIN));
    for (const x of [83, 125]) outlined(ellipse(x, 49, 4, 6), SKIN, 1.5);
    outlined(
      [[90, 65], [84, 52], [83, 37], [90, 24], [103, 18], [117, 22], [125, 35], [125, 50], [118, 65], [104, 69]],
      DARK_HAIR,
      1.9,
    );
    line([[101, 19], [98, 12], [104, 10]], 1.6, deeper(DARK_HAIR));
  });

  ctx.save();
  ctx.translate(-12 * resting, 3 * resting);
  leaning(162, 92, mix(-near * 0.15, -0.36, resting) + sway(0.36, 0.014, 2), () => {
    const w = sway(0.8, 1.2) + breeze * sway(1.6, 2.5);
    outlined(
      [[147, 94], [144, 80], [143, 62], [146, 42], [155, 29], [167, 25], [179, 29], [188, 42], [191, 62], [190, 80], [187 + w, 94], [178 + w, 100], [166 + w * 0.6, 97], [156, 100]],
      BROWN_HAIR,
      1.9,
    );
    outlined([[166, 56], [153, 49], [151, 62], [166, 59]], BOW, 1.4);
    outlined([[168, 56], [181, 49], [183, 62], [168, 59]], BOW, 1.4);
    line(ellipse(167, 57, 2.6, 3.2), 1.6, deeper(BOW), true);
  });
  ctx.restore();

  /* The bench is in front of them, because we sit behind it. */
  const plank = (left: number, right: number, top: number, bottom: number) =>
    outlined(
      [[left, top], [left, top], [135, top - 1], [right, top], [right, top], [right, bottom], [right, bottom], [135, bottom - 1], [left, bottom], [left, bottom]],
      WOOD,
    );
  plank(44, 226, 102, 114);
  plank(36, 234, 136, 143);
  line([[52, 94], [52, 130], [49, FRIENDS.feet]], 3, IRON);
  line([[218, 94], [218, 130], [221, FRIENDS.feet]], 3, IRON);

  const cat = 264;
  const c = sway(1.4, 0.7, 1);
  const tail = sway(0.85, 7) + sway(0.36, 5);
  limb(
    [[cat + 15, 166], [cat + 30, 170], [cat + 37, 160], [cat + 34 + tail * 0.4, 146], [cat + 37 + tail, 133]],
    CREAM,
    7,
    2.5,
  );
  outlined(
    [[cat - 10, 126 + c], [cat - 19, 146], [cat - 22, 170], [cat - 12, 175], [cat + 12, 175], [cat + 22, 170], [cat + 19, 146], [cat + 10, 126 + c], [cat, 121 + c]],
    CREAM,
  );
  const twitch = !still && time % 7.3 < 0.3 ? 4 : 0;
  leaning(cat, 122 + c, -mix(near * 0.16, 0.3, resting) + sway(0.42, 0.03), () => {
    outlined(
      [[cat - 14, 121], [cat - 17, 107], [cat - 16, 96], [cat - 15, 86 - twitch], [cat - 12, 87], [cat - 6, 97], [cat + 6, 97], [cat + 12, 87], [cat + 15, 86], [cat + 16, 96], [cat + 17, 107], [cat + 14, 121], [cat, 127]],
      CREAM,
    );
    for (const x of [-4, 0, 4])
      line([[cat + x, 100], [cat + x * 0.9, 105], [cat + x * 0.8, 109]], 1.8, CREAM_DARK);
  });

  showPaper(ctx, 0.16);
}
