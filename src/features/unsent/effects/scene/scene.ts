import type { LetterPicture } from "../../model/unsent.store";
import { between, clamp } from "../math";
import { prefersReducedMotion } from "../motion";
import { flyAway, LIFE } from "./birds";
import { drawFriends, FRIENDS } from "./friends";
import { drawLeaves, dropLeaf } from "./leaves";
import { createPencil, newSheet, showPaper, steady } from "./pencil";

const MAX_PIXEL_RATIO = 2;
/** Milliseconds after the last key before the heads drift apart again. */
const LISTENS = 900;
/** Seconds into a release before one friend leans on the other. */
const COMFORT = 2.4;

export interface Scene {
  /** Someone is writing, so the friends lean closer. */
  write: () => void;
  /** How far the button has been held, from 0 to 1. */
  hold: (amount: number) => void;
  /** One friend rests on the other once the letter has gone. */
  setTogether: (together: boolean) => void;
  /** The words fly away. Returns a way to stop early. */
  release: (picture: LetterPicture, onDone: () => void) => () => void;
}

let current: Scene | null = null;

/** The scene on the page now, if this browser can draw one. */
export const getScene = () => current;

/** A few pencil strokes under the bench, so nobody floats. */
function drawShade(scale: number, ratio: number) {
  const reach = 165 * scale;
  const { canvas, ctx } = newSheet(reach * 2, 40, ratio);
  const pencil = createPencil(ctx);
  for (let i = 0; i < (reach * 2) / 6; i++) {
    const x = i * 6 + steady(i) * 4;
    const near = 1 - Math.abs(x - reach) / reach;
    if (steady(i * 3) > 0.25 + near * 0.6) continue;
    pencil.line(
      [[x + 8, 4], [x + 3, 7 + near * 4], [x - 3, 9 + near * 7 * steady(i * 7)]],
      1.2,
      "#bdbcc2",
    );
  }
  showPaper(ctx, 0.4);
  return { canvas, reach };
}

/**
 * Draws the friends where `bench` sits, and everything that falls past them.
 * Returns a way to stop, or null when the browser cannot draw.
 */
export function startScene(canvas: HTMLCanvasElement, bench: HTMLElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const still = prefersReducedMotion();
  const leaves = drawLeaves();
  let ratio = 1;
  let width = 0;
  let height = 0;
  let ground = 0;
  let scale = 0;
  let friends: ReturnType<typeof newSheet> | null = null;
  let pencil: ReturnType<typeof createPencil> | null = null;
  let shade: ReturnType<typeof drawShade> | null = null;

  let request = 0;
  let last = performance.now();
  let pose = -1;
  let typedAt = -Infinity;
  let held = 0;
  let together = false;
  let lean = 0;
  let rest = 0;
  let breeze = 0;
  let falling: ReturnType<typeof dropLeaf>[] = [];
  let nextLeaf = last / 1000 + 7;
  let leaving: { draw: ReturnType<typeof flyAway>; time: number; onDone: () => void } | null =
    null;

  const drawPose = (time: number) => {
    if (friends && pencil)
      drawFriends(friends.ctx, pencil, {
        time,
        still,
        breeze,
        rest,
        lean: lean * 0.8,
      });
  };

  const paint = (time: number, dt: number) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (friends && shade) {
      const middle = width / 2;
      ctx.drawImage(shade.canvas, middle - shade.reach, ground - 4, shade.reach * 2, 40);
      ctx.drawImage(
        friends.canvas,
        middle - FRIENDS.middle * scale,
        ground - FRIENDS.feet * scale + 5,
        FRIENDS.width * scale,
        FRIENDS.height * scale,
      );
    }
    falling = falling.filter((fall) => fall(ctx, time, dt, ground));
    leaving?.draw(ctx, leaving.time, width);
  };

  /** Follows the layout, which decides whether there is room for a bench. */
  const place = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const room = bench.offsetHeight;
    ground = room ? bench.offsetTop + room - 2 : height + 10;
    scale = Math.min(1.5, room / FRIENDS.feet, width / FRIENDS.width);

    const wide = Math.round(width * ratio);
    const tall = Math.round(height * ratio);
    if (canvas.width !== wide || canvas.height !== tall) {
      canvas.width = wide;
      canvas.height = tall;
    }
    const sharp = Math.round(FRIENDS.width * scale * ratio);
    if (!room) {
      friends = pencil = shade = null;
    } else if (friends?.canvas.width !== sharp) {
      friends = newSheet(FRIENDS.width, FRIENDS.height, scale * ratio);
      pencil = createPencil(friends.ctx);
      shade = drawShade(scale, ratio);
    }
    const now = performance.now() / 1000;
    drawPose(now);
    paint(now, 0);
  };

  const frame = (now: number) => {
    request = requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    const time = now / 1000;
    last = now;

    const listening = now - typedAt < LISTENS;
    lean += ((listening ? 1 : 0) - lean) * Math.min(1, dt * (listening ? 2.2 : 0.6));
    breeze += ((leaving ? 1 : held * 0.5) - breeze) * Math.min(1, dt * 0.9);
    const comfort = together || (leaving !== null && leaving.time > COMFORT);
    rest = clamp(rest + dt * (comfort ? 0.3 : -0.5));

    if (!leaving && time > nextLeaf) {
      nextLeaf = time + between(14, 22);
      if (friends) falling.push(dropLeaf(leaves, width));
    }
    if (leaving) leaving.time += dt;

    // A person at rest needs far fewer drawings than a leaf in the air.
    const lively = lean > 0.05 || (rest > 0 && rest < 1);
    const next = Math.floor(time * (lively ? 30 : 20));
    const moved = next !== pose;
    if (moved) {
      pose = next;
      drawPose(time);
    }
    if (moved || leaving || falling.length) paint(time, dt);

    if (leaving && leaving.time > LIFE) {
      const { onDone } = leaving;
      leaving = null;
      onDone();
    }
  };

  const scene: Scene = {
    write() {
      typedAt = performance.now();
    },
    hold(amount) {
      held = amount;
    },
    setTogether(value) {
      together = value;
      if (!still) return;
      rest = value ? 1 : 0;
      place();
    },
    release(picture, onDone) {
      held = 0;
      const mine = { draw: flyAway(picture), time: 0, onDone };
      leaving = mine;
      return () => {
        if (leaving === mine) leaving = null;
      };
    },
  };

  const sizes = new ResizeObserver(place);
  sizes.observe(canvas);
  sizes.observe(bench);
  void document.fonts.ready.then(() => {
    if (current === scene) place();
  });
  if (!still) request = requestAnimationFrame(frame);
  current = scene;

  return () => {
    cancelAnimationFrame(request);
    sizes.disconnect();
    if (current === scene) current = null;
  };
}
