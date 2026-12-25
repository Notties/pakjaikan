import { clamp, smooth } from "../math";
import { EIGHTH, LASTS, ROLLED, sideOf, straight } from "./cat";
import type { Life } from "./life";
import { draw, type PictureName } from "./pictures";
import { at } from "./place";

/** How far its feet are below the middle of its drawings. */
const FEET = 56.24;
/** Drawings of the tail from each side, for one swing. */
const TAILS = 40;

/** From 0 to 1 and back, over `lasts` seconds. */
const thereAndBack = (since: number, lasts: number, there: number, back: number) =>
  smooth(clamp(Math.min(since / there, (lasts - since) / back)));

export function drawShade(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  strength: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.46);
  const shade = ctx.createRadialGradient(0, 0, size / 4, 0, 0, size);
  shade.addColorStop(0, `rgb(${color} / ${strength})`);
  shade.addColorStop(1, `rgb(${color} / 0)`);
  ctx.fillStyle = shade;
  ctx.fillRect(-size, -size, size * 2, size * 2);
  ctx.restore();
}

/** The cat by day, in the middle of whatever it is doing. */
export function drawCat(ctx: CanvasRenderingContext2D, { cat, time }: Life) {
  const { state, since } = cat;
  const [x, y] = at(cat.x, 0, cat.z);
  const flip = cat.angle < 0;
  const side = sideOf(cat);
  const between = Math.round((Math.abs(cat.angle) / EIGHTH) * 2);

  const leap = state === "pounce" ? clamp((since / LASTS.pounce - 0.25) / 0.5) : 0;
  const lift = Math.sin(leap * Math.PI);
  const wide =
    state === "belly" || state === "side" || state === "roll" ? 1.2
    : state === "loaf" || state === "sit" ? 1.02
    : 0.92;
  drawShade(ctx, x + 7 + lift * 14, y - 3, 40 * wide * (1 - lift * 0.25), "104 150 138", 0.42 - 0.2 * lift);

  const put = (name: PictureName, frame: number, breath = 1, sway = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.transform(flip ? -1 : 1, 0, sway, breath, 0, 0);
    ctx.translate(0, -FEET);
    draw(ctx, name, frame);
    ctx.restore();
  };
  const stand = () => put("stand", between);

  /** Five drawings of the head, from one side to the other. */
  const look = Math.round(clamp(2 - (cat.look / 0.45) * (flip ? -1 : 1), 0, 4));
  const blinks = cat.blink > 0;
  const breath = 1 + 0.011 * Math.sin(time * 2.2);

  switch (state) {
    case "sit": {
      const { acted } = cat;
      const left = cat.actLasts - acted;
      if (cat.act === "lick") {
        const frame =
          acted < 0.13 || left < 0.13 ? 0
          : acted < 0.28 || left < 0.28 ? 1
          : 2 + (Math.floor(acted / 0.1) % 5);
        put("lick", side * 7 + frame, breath);
      } else if (cat.act === "ear") {
        const frame =
          acted < 0.12 || left < 0.12 ? 0
          : acted < 0.26 || left < 0.26 ? 1
          : 2 + (Math.floor(acted / 0.06) % 4);
        put("ear", side * 6 + frame);
      } else if (cat.act === "bat") {
        const reach = Math.sin(((acted % 0.625) / 0.625) * Math.PI) ** 0.8;
        put("bat", side * 6 + Math.round(5 * reach), breath);
      } else {
        put(blinks && side < 3 ? "shut" : "sit", side * 5 + look, breath);
      }
      const swing = (cat.tail % 1) * TAILS;
      const first = Math.floor(swing) % TAILS;
      put("tail", side * TAILS + first, breath);
      if (swing % 1 > 0.02) {
        ctx.save();
        ctx.globalAlpha *= swing % 1;
        put("tail", side * TAILS + ((first + 1) % TAILS), breath);
        ctx.restore();
      }
      return;
    }
    case "rise":
    case "down": {
      const done = clamp(since / LASTS[state]);
      return put("rise", side * 7 + Math.round((state === "rise" ? done : 1 - done) * 6));
    }
    case "stretch": {
      const far = thereAndBack(since, LASTS.stretch, 0.6, 0.45);
      const frame = Math.round(far * 5);
      if (!frame) return put("stand", side * 2);
      return put("long", side * 5 + frame - 1, 1, far > 0.95 ? 0.012 * Math.sin(time * 16) : 0);
    }
    case "sniff": {
      const far = thereAndBack(since, LASTS.sniff, 0.5, 0.4);
      const frame = Math.round(far * (1.6 + 0.5 * Math.sin(since * 9)));
      return frame ? put("long", side * 5 + frame - 1) : stand();
    }
    case "lie":
    case "getup": {
      const done = clamp(since / LASTS[state]);
      const frame = Math.round((state === "lie" ? done : 1 - done) * 4);
      return frame ? put("loaf", side * 7 + frame - 1) : put("stand", side * 2);
    }
    case "roll": {
      const way = ROLLED[cat.rollTo] - cat.rollFrom;
      const come = Math.min(Math.abs(way), since / LASTS.rollStep);
      const frame = Math.round(cat.rollFrom + Math.sign(way) * come);
      return frame ? put("roll", (side - 1) * 6 + frame - 1) : put("loaf", side * 7 + 3);
    }
    case "belly":
      return put(
        "belly",
        (side - 1) * 16 + (cat.eyesOpen ? 8 : 0) + (Math.floor((cat.paws % 1) * 8) % 8),
      );
    case "side":
      return put("side", side - 1, 1 + 0.02 * Math.sin(time * 1.6));
    case "loaf": {
      const asleep = since > 3.2 && cat.wait >= 0.6;
      const frame = asleep || blinks ? 6 : look < 2 ? 4 : look > 2 ? 5 : 3;
      return put("loaf", side * 7 + frame, 1 + 0.02 * Math.sin(time * 1.7));
    }
    case "crouch":
      if (since < 0.16) return stand();
      return put("jump", side * 9 + 1, 1, 0.05 * Math.sin(since * 30) * clamp((since - 0.2) * 8));
    case "pounce":
      return put(
        "jump",
        side * 9 + Math.min(8, Math.floor(clamp(since / LASTS.pounce) * 9)),
      );
    default: {
      const turns = state === "turn" && Math.abs(straight(cat.facing - cat.angle)) > 0.03;
      if (cat.speed <= 0.1 && !turns) return stand();
      const stride = turns ? since * 1.6 : cat.stride;
      return put("walk", between * 8 + (Math.floor((stride % 1) * 8) % 8));
    }
  }
}
