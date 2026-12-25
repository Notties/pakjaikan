import { clamp, curve, ease, mix, smooth, span } from "../math";
import { CAT_SIZE } from "./cat";
import { drawCat, drawShade } from "./cat-drawing";
import { stepButterfly } from "./butterfly";
import { type Life, newLife, TURN } from "./life";
import type { View } from "./meadow";
import { drawFirefly, type Firefly, lampAt } from "./night";
import { type Point, steady } from "./pencil";
import { draw, drawWings } from "./pictures";
import { at, BULB, CAT_HOME } from "./place";

/** Seconds. When the cat sneezes, birds land, the question comes, and it is over. */
const SNEEZES = 3.1;
const BIRDS_LAND = 5.55;
const INVITES = 7.6;
const ENDS = 9;
const BIRDS = 30;

/** What can be heard as it happens, and when. */
const CUES = {
  day: [
    [0, "starts"], [0.25, "flutters"], [1.62, "lands"], [2.35, "tickles"], [SNEEZES - 0.03, "sneezes"],
    [3.35, "widens"], [3.75, "grows"], [BIRDS_LAND - 2, "gathers"], [BIRDS_LAND, "spells"],
    [7.2, "settles"], [INVITES + 0.05, "asks"],
  ],
  night: [
    [0, "starts"], [0.25, "glows"], [1.7, "lands"], [2.16, "flicks"], [2.51, "flicks"],
    [2.95, "drifts"], [3, "widens"], [BIRDS_LAND - 2, "gathers"], [5, "lights"], [BIRDS_LAND, "spells"],
    [7.2, "settles"], [INVITES + 0.05, "asks"],
  ],
} as const;
export type Cue = (typeof CUES)["day" | "night"][number][1];

/** Up close the cat is kept larger than it is shown. */
const NEAR_SIZE = (CAT_SIZE * 0.5) / (3 * 0.62);
const TALL = CAT_SIZE * 128.73;
const FOOT = at(CAT_HOME.x, 0, CAT_HOME.z);

/** From when each drawing of the cat shows, and how far its nose is from its middle. */
const TRACK: readonly (readonly [from: number, frame: number, nose: number])[] = [
  [1.55, 0, 34.82], [1.617, 1, 34.49], [1.683, 2, 33.8], [1.75, 3, 33.15],
  [1.817, 4, 32.5], [1.883, 5, 30.15], [1.95, 6, 26.76], [2.017, 7, 25.0],
  [2.083, 8, 22.65], [2.15, 9, 22.47], [2.217, 10, 22.54], [2.283, 11, 22.61],
  [2.35, 12, 22.65], [2.417, 13, 22.65], [2.483, 13, 22.65], [2.55, 14, 22.65],
  [2.617, 15, 22.65], [2.683, 16, 20.48], [2.75, 17, 18.13], [2.817, 18, 15.89],
  [2.883, 19, 12.34], [2.95, 20, 11.26], [3.017, 21, 10.29], [3.083, 22, 20.17],
  [3.15, 23, 37.22], [3.217, 24, 39.68], [3.283, 25, 39.43], [3.35, 26, 34.33],
  [3.417, 27, 29.23], [3.483, 28, 27.25], [3.55, 29, 25.0], [3.617, 30, 23.1],
  [3.683, 31, 22.25], [3.75, 32, 20.71], [3.817, 33, 18.96], [3.883, 34, 17.54],
  [3.95, 35, 16.96], [4.1, 36, 18.07], [4.22, 37, 20.04], [4.36, 38, 22.66],
  [4.6, 39, 25.2],
];
const trackAt = (time: number) => TRACK.findLast(([from]) => time >= from) ?? TRACK[0];

const noseAt = (time: number, night: boolean): Point =>
  night
    ? [FOOT[0] - 7.8, FOOT[1] - 0.3 * TALL + 45]
    : [FOOT[0] + 34.2, FOOT[1] - 0.36 * TALL + trackAt(time)[2]];

/** A place in the drawing as a place above the grass beside the cat. */
const besideCat = ([x, y]: Point) => {
  const across = (x - FOOT[0]) / 210.22;
  return { x: CAT_HOME.x + across, y: (FOOT[1] - y) / 128.73, z: CAT_HOME.z + across };
};

/** The cat of the first seconds. By day it hands over to the one that walks about. */
export function drawNearCat(ctx: CanvasRenderingContext2D, life: Life, night: boolean) {
  const time = life.opening ?? 0;
  const [x, y] = FOOT;
  if (night) drawShade(ctx, x + 4, y + 1, 62, "14 18 38", 0.6);
  else drawShade(ctx, x + 7, y - 3, 44, "104 150 138", 0.42);
  const put = (frame: number, alpha = 1) => {
    if (alpha <= 0) return;
    const breath = night ? 1 : 1 + 0.012 * Math.sin(life.time * 1.9) * (time < 1.8 ? 1 : 0.4);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.scale(1, breath);
    ctx.translate(0, -(night ? 0.3 : 0.36) * TALL);
    ctx.scale(NEAR_SIZE, NEAR_SIZE);
    draw(ctx, night ? "near-n" : "near-d", frame);
    ctx.restore();
  };
  if (night) {
    // Its ear flicks twice. Otherwise it only breathes.
    const flick = Math.max(...[2.2, 2.55].map((when) => 1 - Math.abs(time - when) / 0.09));
    if (flick > 0) return put(flick > 0.5 ? 4 : 3);
    const breath = Math.sin((TURN * life.time) / 5.8);
    put(0);
    return put(breath > 0 ? 1 : 2, Math.abs(breath));
  }
  const handsOver = smooth(span(time, 5.3, 5.7));
  if (handsOver < 1) put(trackAt(time)[1]);
  if (handsOver > 0) {
    ctx.save();
    ctx.globalAlpha *= handsOver;
    drawCat(ctx, life);
    ctx.restore();
  }
}

interface FlockBird {
  x: number;
  y: number;
  /** Chances of its own, so no two birds fly alike. */
  a: number;
  b: number;
  c: number;
  lands: number;
  flies: number;
  way: readonly Point[];
}

/** Birds that come in from both sides, each to its own place in the name. */
function gather(box: DOMRect, large: number, { width, height }: View): FlockBird[] {
  const wide = box.width * large;
  return Array.from({ length: BIRDS }, (_, i) => {
    const [a, b, c] = [steady(i * 3.1 + 2), steady(i * 5.3 + 9), steady(i * 7.7 + 5)];
    const left = c < 0.5;
    const along = (i + 0.5) / BIRDS;
    const x = width / 2 - wide / 2 + along * wide;
    const y = height * 0.3 + box.height * large * (a * 0.22 - 0.08);
    return {
      x, y, a, b, c,
      lands: along * 1.15 + a * 0.14,
      flies: 1.75 + b * 0.55,
      way: [
        [left ? -70 : width + 70, height * (0.62 + 0.5 * a)],
        [
          width * (left ? 0.02 + 0.3 * b : 1.04 - 0.2 * b),
          height * (0.68 - 0.34 * steady(i * 2.3 + 1)),
        ],
        [
          x + (left ? -1 : 1) * width * (0.1 + 0.34 * steady(i * 4.7 + 3)),
          y + height * (0.2 - 0.36 * steady(i * 6.1 + 4)),
        ],
        [x, y],
      ],
    };
  });
}

/**
 * So close that there is only a cat, and something small that lands on its
 * nose: a butterfly, and the cat sneezes, or by night a firefly, and its ear
 * flicks. Then we step back, everything grows into its place, and birds
 * become the name.
 */
export function createOpening(
  life: Life,
  view: View,
  night: boolean,
  name: HTMLElement,
  { onInvite, onCue }: { onInvite: () => void; onCue: (cue: Cue) => void },
) {
  const { left, top, scale, width, height } = view;
  const range = document.createRange();
  range.selectNodeContents(name);
  const box = range.getBoundingClientRect();
  const large = Math.min(3.6, (width * 0.48) / box.width);
  const home = { x: box.left + box.width / 2, y: box.top + box.height / 2 };

  const cat = {
    x: left + (FOOT[0] + (night ? 0 : 8)) * scale,
    y: top + (FOOT[1] - (night ? 26 : 34)) * scale,
  };
  const closest = (Math.min(width, height * 0.8) * (night ? 0.92 : 0.98)) / (156 * scale);

  // Everyone starts from the same place each time.
  Object.assign(life, newLife(), { awake: life.awake, opening: 0, lamp: night ? 0 : 1 });
  life.cat.look = -0.5;
  life.pair.wait = 9;
  life.guest.wait = 14;
  life.wind.next = 9;
  life.garden.nextPetal = 8;
  Object.assign(life.butterfly, { wait: 99, alpha: 1 });

  let time = 0;
  let invited = false;
  let cued = 0;
  const cues = CUES[night ? "night" : "day"];
  let sneezed = false;
  let flock: FlockBird[] = [];
  let sneeze: { x: number; y: number; speedX: number; speedY: number; age: number }[] = [];
  const firefly: Firefly = { x: 0, y: 0, light: 0 };

  /** Shows the name from left to right, large in the sky or in its place. */
  const placeName = (shown: number, settled: number) => {
    const mask = `linear-gradient(90deg, #000 ${(shown * 105 - 5).toFixed(1)}%, transparent ${(shown * 105).toFixed(1)}%)`;
    name.style.maskImage = mask;
    name.style.setProperty("-webkit-mask-image", mask);
    const x = mix(width / 2, home.x, settled) - home.x;
    const y = mix(height * 0.3, home.y, settled) - home.y;
    name.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${mix(large, 1, settled).toFixed(4)})`;
  };
  placeName(0, 0);

  /** Onto its nose, a moment there, and to the lamp, which comes on. */
  const moveFirefly = () => {
    const [noseX, noseY] = noseAt(time, true);
    const come = smooth(span(time, 0.2, 1.7));
    const go = span(time, 2.85, 5);
    const gone = go ** 2.6;
    const x = go
      ? mix(noseX, BULB[0], gone) + Math.sin(go * 7) * 34 * (1 - go)
      : mix(noseX - 150, noseX, come) + Math.sin(time * 3.1) * 64 * (1 - come) * come;
    const y = go
      ? mix(noseY - 5, BULB[1] + 8, gone) - Math.sin(go * Math.PI) * 34
      : mix(noseY - 120, noseY - 5, come) + Math.sin(time * 4.3) * 22 * (1 - come);
    const light =
      smooth(span(time, 0.1, 0.7)) *
      (1 - smooth(span(time, 5, 5.5))) *
      (0.72 + 0.28 * Math.sin(time * 2.6));
    Object.assign(firefly, { x, y, light });
  };

  /** Down onto its nose, until the cat sneezes. */
  const moveButterfly = (dt: number) => {
    const { butterfly } = life;
    const nose = noseAt(time, false);
    butterfly.here = time > 0.25;
    if (time < SNEEZES) {
      const place = besideCat(nose);
      const left = (1 - span(time, 0.25, 1.65)) ** 2.2;
      const rests = time > 1.62;
      const drift = rests ? 0 : -0.35 * left;
      Object.assign(butterfly, {
        rests,
        speed: { x: drift, y: 0, z: drift },
        x: place.x + left * (1.15 + 0.16 * Math.sin(time * 6)),
        y: place.y + left * (0.95 + 0.3 * Math.sin(time * 7.2)),
        z: place.z + left * (0.35 - 0.2 * Math.sin(time * 5)),
        alpha: smooth(span(time, 0.25, 0.7)),
        beat: butterfly.beat + dt * (rests ? 2.6 : 15),
      });
      return;
    }
    if (!sneezed) {
      sneezed = true;
      Object.assign(butterfly, {
        rests: false, goal: "air", wait: 2.6, left: 30,
        to: { x: 2, y: 1.75, z: 0.75 },
        speed: { x: 0.5, y: 2.3, z: 0.2 },
      });
      sneeze = Array.from({ length: 9 }, (_, i) => ({
        x: nose[0] + 3,
        y: nose[1] + 4,
        speedX: 58 + steady(i) * 92,
        speedY: 44 + (steady(i + 20) - 0.5) * 96,
        age: -steady(i + 40) * 0.06,
      }));
    }
    stepButterfly(life, dt);
  };

  const drawFlock = (ctx: CanvasRenderingContext2D) => {
    for (const { a, b, c, x, y, lands, flies, way } of flock) {
      const since = time - BIRDS_LAND - lands + flies;
      const flown = since / flies;
      if (flown > 0 && flown < 1) {
        const on = (axis: 0 | 1, amount: number) =>
          curve(way[0][axis], way[1][axis], way[2][axis], way[3][axis], amount);
        const along = 1 - (1 - flown) ** 1.7;
        const next = Math.min(1, along + 0.012);
        const here = [on(0, along), on(1, along)];
        const flip = on(0, next) > here[0];
        const open = 1 - smooth(span(flown, 0.86, 1));
        const near = (0.7 + b * 0.5) * (1 + 2.3 * (1 - along) ** 2.1);
        const size = (0.1 + 0.26 * open) * near;
        ctx.save();
        ctx.translate(here[0], here[1]);
        ctx.rotate(clamp((on(1, next) - here[1]) / 14, -0.35, 0.35) * (flip ? 1 : -1));
        ctx.scale(flip ? -size : size, size);
        ctx.globalAlpha = (1 - smooth(span(flown, 0.93, 1))) * (0.7 + b * 0.3);
        drawWings(ctx, since * (2.6 + a) + c, night);
        ctx.restore();
      }
      // A pinch of dust where it lands, which the name comes out of.
      const dust = ((flown - 0.92) * flies) / 0.7;
      if (dust <= 0 || dust >= 1) continue;
      ctx.fillStyle = night ? "#dedcea" : "#5b5a61";
      ctx.globalAlpha = 0.7 * Math.sin(Math.PI * dust);
      const left = 1 - smooth(dust);
      for (let i = 0; i < 9; i++) {
        const across = steady(i * 9.1 + a * 50) - 0.5;
        const down = steady(i * 4.3 + c * 50) - 0.5;
        ctx.fillRect(x + across * (24 + 34 * left), y + down * 30 - left * 14, 1.4, 1.4);
      }
    }
    ctx.globalAlpha = 1;
  };

  return {
    get over() {
      return time > ENDS;
    },
    /** Moves everything that is not moved by itself yet. */
    step(dt: number) {
      time += dt;
      life.opening = time;
      for (; cued < cues.length && time >= cues[cued][0]; cued++) onCue(cues[cued][1]);
      if (time > BIRDS_LAND - 2.7 && !flock.length) flock = gather(box, large, view);
      placeName(span(time, BIRDS_LAND, BIRDS_LAND + 1.35), ease(span(time, 7.1, 8.2)));
      if (night) {
        life.lamp = lampAt(time);
        moveFirefly();
      } else {
        moveButterfly(dt);
        for (const drop of sneeze) {
          drop.age += dt;
          if (drop.age <= 0) continue;
          drop.x += drop.speedX * dt;
          drop.y += drop.speedY * dt;
          drop.speedX *= Math.exp(-dt * 3.2);
          drop.speedY *= Math.exp(-dt * 3.2);
        }
      }
      if (time > INVITES && !invited) {
        invited = true;
        onInvite();
      }
    },
    /** `drawScene` draws in the units of the drawing, from as close as we are now. */
    paint(ctx: CanvasRenderingContext2D, drawScene: () => void) {
      const back = ease(span(time, night ? 2.95 : 3.2, 5.95));
      const zoom = Math.exp(Math.log(closest) * (1 - back));
      ctx.save();
      ctx.translate(
        mix(width / 2, cat.x, back) - cat.x * zoom + left * zoom,
        mix(height * 0.5, cat.y, back) - cat.y * zoom + top * zoom,
      );
      ctx.scale(scale * zoom, scale * zoom);
      ctx.save();
      ctx.globalAlpha = smooth(span(time, 0, 0.7));
      drawScene();
      ctx.restore();
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = "#8f8a8c";
      for (const { x, y, age } of sneeze) {
        if (age <= 0 || age > 0.6) continue;
        ctx.globalAlpha = 0.75 * Math.min(1, age * 14) * (1 - span(age, 0.12, 0.6));
        ctx.beginPath();
        ctx.arc(x, y, 0.7 + age * 2.4, 0, TURN);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (night) drawFirefly(ctx, firefly);
      ctx.restore();
      drawFlock(ctx);
    },
    /** Leaves the name to the page again, and everyone to themselves. */
    finish() {
      life.opening = null;
      life.lamp = 1;
      life.butterfly.alpha = 1;
      if (!life.butterfly.here) life.butterfly.wait = 2;
      for (const property of ["mask-image", "-webkit-mask-image", "transform"])
        name.style.removeProperty(property);
    },
  };
}

export type Opening = ReturnType<typeof createOpening>;
