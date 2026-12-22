import { clamp, curve, ease, mix, smooth, span } from "../math";
import { CAT_NOSE } from "./cat";
import { MIDDLE } from "./garden";
import { FRIENDS } from "./friends";
import { steady } from "./pencil";
import { butterflyAt, drawFlyingBird, fireflyAt, type Visitor } from "./visitors";

/** Seconds. The page is ready to write on all along. */
const INVITES = 7;
const ENDS = 8.3;
/** When the birds land and become the name. */
const BIRDS_LAND = 4.8;
const BIRDS = 30;
/** How much faster it goes once someone does not want to wait. */
const HURRY = 6;

export interface Stage {
  width: number;
  height: number;
  ground: number;
  scale: number;
  night: boolean;
}

/** What the scene looks like at one moment of the opening. */
export interface Moment {
  /** How the page is moved and enlarged to look closer. */
  view: { x: number; y: number; zoom: number };
  leaves: number;
  flowers: number;
  /** How far the sun is up, or the lamp is on. */
  lit: number;
  stars: number;
  sleep: number;
  visitor: Visitor | null;
  eyes: readonly [number, number];
  /** The cat has turned round to look at us. */
  faces: boolean;
  wink: boolean;
  flick: boolean;
}

interface FlockBird {
  x: number;
  y: number;
  /** Three chances, so no two birds fly alike. */
  a: number;
  b: number;
  c: number;
  lands: number;
  flies: number;
  from: readonly [number, number];
  past: readonly [number, number];
  near: readonly [number, number];
}

/** Birds that come in from both sides, each to its own place in the name. */
function gather(name: HTMLElement, { width, height }: Stage): FlockBird[] {
  const range = document.createRange();
  range.selectNodeContents(name);
  const box = range.getBoundingClientRect();
  return Array.from({ length: BIRDS }, (_, i) => {
    const a = steady(i * 3.1 + 2);
    const b = steady(i * 5.3 + 9);
    const c = steady(i * 7.7 + 5);
    const left = c < 0.5;
    const along = (i + 0.5) / BIRDS;
    const x = box.left + along * box.width;
    const y = box.top + box.height * (0.42 + a * 0.22);
    return {
      x, y, a, b, c,
      lands: along * 1.15 + a * 0.14,
      flies: 1.95 + b * 0.65,
      from: [left ? -70 : width + 70, height * (0.62 + 0.5 * a)],
      past: [width * (left ? 0.1 + 0.3 * b : 0.9 - 0.3 * b), height * (0.62 - 0.2 * a)],
      near: [x + (left ? -1 : 1) * width * (0.18 + 0.2 * a), y + height * (0.16 - 0.3 * c)],
    };
  });
}

/**
 * So close that there is only a cat, and something small that lands on its
 * nose. Then we step back: the tree opens, or the lamp comes on, and birds
 * become the name, which goes up to its place.
 */
export function createOpening(stage: Stage, name: HTMLElement, onInvite: () => void) {
  const { width, height, ground, scale, night } = stage;
  const style = getComputedStyle(name);
  const box = name.getBoundingClientRect();
  const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  const large = Math.min(3.6, (width * 0.6) / (box.width - padding));
  const home = { x: box.left + box.width / 2, y: box.top + box.height / 2 };

  const originX = width / 2 - MIDDLE * scale;
  const originY = ground - FRIENDS.feet * scale + 5;
  const cat = {
    x: originX + (night ? 268 : 264) * scale,
    y: originY + (night ? 152 : 106) * scale,
  };
  const small = Math.min(width, height);
  const closest = night
    ? clamp((small * 0.74) / (72 * scale), 4, 8)
    : clamp((small * 0.52) / (34 * scale), 4, 11);

  let time = 0;
  let speed = 1;
  let invited = false;
  let flock: FlockBird[] | null = null;
  let eyes: readonly [number, number] = [0, 0];

  /** Shows the name from left to right, large in the sky or in its place. */
  const placeName = (shown: number, settled: number) => {
    const mask = `linear-gradient(90deg, #000 ${(shown * 105 - 5).toFixed(1)}%, transparent ${(shown * 105).toFixed(1)}%)`;
    name.style.maskImage = mask;
    name.style.setProperty("-webkit-mask-image", mask);
    const x = mix(width / 2, home.x, settled) - home.x;
    const y = mix(height * 0.33, home.y, settled) - home.y;
    name.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${mix(large, 1, settled).toFixed(4)})`;
  };
  placeName(0, 0);

  const cameraNow = () => {
    const back = ease(span(time, 2.15, 5.35));
    const zoom = Math.exp(Math.log(closest) * (1 - back));
    return {
      x: mix(width / 2, cat.x, back) - cat.x * zoom,
      y: mix(height * 0.47, cat.y, back) - cat.y * zoom,
      zoom,
    };
  };

  /** The lamp flickers twice before it stays on. */
  const lampNow = () =>
    time < 4.75 ? 0
    : time < 4.84 ? 0.55
    : time < 4.95 ? 0.2
    : mix(0.5, 1, smooth(span(time, 4.95, 5.6)));

  return {
    hurry() {
      speed = HURRY;
    },
    get over() {
      return time > ENDS;
    },
    advance(dt: number): Moment {
      time += dt * speed;
      if (!flock && time > BIRDS_LAND - 2.7) {
        placeName(1, 0);
        flock = gather(name, stage);
      }
      placeName(span(time, BIRDS_LAND, BIRDS_LAND + 1.35), ease(span(time, 6.4, 7.5)));
      if (time > INVITES && !invited) {
        invited = true;
        onInvite();
      }

      const visitor = night ? fireflyAt(time - 0.25) : butterflyAt(time - 0.25);
      const [noseX, noseY] = CAT_NOSE.day;
      const look = visitor
        ? [
            clamp((visitor.x - noseX) / 18, -1.3, 1.3),
            visitor.landed ? 1 : clamp((visitor.y - noseY + 3) / 22, -1.5, 1),
          ]
        : [0, 0];
      const follow = Math.min(1, dt * 7);
      eyes = [mix(eyes[0], look[0], follow), mix(eyes[1], look[1], follow)];

      return {
        view: cameraNow(),
        leaves: span(time, 3.3, 5.6),
        flowers: span(time, 4.1, 6.1),
        lit: night ? lampNow() : mix(0.45, 1, smooth(span(time, 2.4, 5.6))),
        stars: smooth(span(time, 3, 5)),
        sleep: smooth(span(time, 1, 2)),
        visitor,
        eyes,
        faces: !night && time > 0.65 && time < 3.6,
        wink: Math.abs(time - 2.3) < 0.09,
        flick: night && Math.abs(time - 2.25) < 0.2,
      };
    },
    drawFlock(ctx: CanvasRenderingContext2D) {
      for (const bird of flock ?? []) {
        const { a, b, c, x, y, from, past, near } = bird;
        const since = time - BIRDS_LAND - bird.lands + bird.flies;
        const flown = since / bird.flies;
        if (flown > 0 && flown < 1) {
          const at = 1 - (1 - flown) ** 1.7;
          const place = (axis: 0 | 1, end: number, at: number) =>
            curve(from[axis], past[axis], near[axis], end, at);
          const birdY = place(1, y, at);
          const falls = place(1, y, Math.min(1, at + 0.012)) - birdY;
          const open = 1 - smooth(span(flown, 0.88, 1));
          const close = (0.7 + b * 0.5) * (1 + 5 * (1 - at) ** 2.1);
          drawFlyingBird(
            ctx,
            {
              x: place(0, x, at),
              y: birdY,
              size: (3 + 9 * open) * close,
              open,
              beat: since * (4.4 + a * 1.3) + c * 5,
              effort: 0.75 + 0.25 * Math.sin(since * 0.9 + a * 7),
              turn: clamp(falls / 14, -0.35, 0.35),
              alpha: (1 - smooth(span(flown, 0.94, 1))) * (0.62 + b * 0.38),
              line: 1.05 + close * 0.55,
            },
            night,
          );
        }
        // A pinch of dust where it lands, which the name comes out of.
        const dust = ((flown - 0.92) * bird.flies) / 0.7;
        if (dust <= 0 || dust >= 1) continue;
        ctx.fillStyle = night ? "#dedcea" : "#5b5a61";
        ctx.globalAlpha = 0.7 * Math.sin(Math.PI * dust);
        const left = 1 - smooth(dust);
        for (let i = 0; i < 9; i++) {
          const across = steady(i * 9.1 + a * 50) - 0.5;
          const down = steady(i * 4.3 + c * 50) - 0.5;
          ctx.fillRect(x + across * (24 + 34 * left), y + down * 30 - left * 14, 1.4, 1.4);
        }
        ctx.globalAlpha = 1;
      }
    },
    /** Leaves the name to the page again. */
    finish() {
      for (const property of ["mask-image", "-webkit-mask-image", "transform"])
        name.style.removeProperty(property);
    },
  };
}

export type Opening = ReturnType<typeof createOpening>;
