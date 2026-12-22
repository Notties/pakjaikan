import type { LetterPicture } from "../../model/unsent.store";
import { daylight, towards } from "../daylight";
import { between, clamp, ramp, smooth } from "../math";
import { prefersReducedMotion } from "../motion";
import { createPainter, type Target } from "./painter";
import {
  CARRY,
  DIVERGENCE,
  FLOW,
  PRESSURE,
  RELAX,
  SHOW,
} from "./shaders";

export type Fog = NonNullable<ReturnType<typeof createFog>>;

const MAX_PIXEL_RATIO = 1.75;
const PRESSURE_STEPS = 14;
const MAX_PUSHES = 4;

/** Seconds. The words turn to ink, drift, and thin out into the fog. */
const POUR_AT = 0.3;
const WARM_FROM = 2;
const DURATION = 4.5;

/** One slow breath: in for four seconds, out for five. */
const BREATH = 9;
const BREATH_IN = 4;
const RESTING_BREATH = 0.35;

interface Push {
  x: number;
  y: number;
  size: number;
  /** How far the fog opens here, from 0 to 1. */
  part?: number;
  moveX?: number;
  moveY?: number;
  /** Outwards from the point, or inwards when negative. */
  burst?: number;
}

interface Release {
  time: number;
  poured: boolean;
  picture: LetterPicture;
  onDone: () => void;
}

function createFog() {
  const painter = createPainter();
  if (!painter) return null;

  const flow = painter.createProgram(FLOW);
  const divergence = painter.createProgram(DIVERGENCE);
  const pressure = painter.createProgram(PRESSURE);
  const relax = painter.createProgram(RELAX);
  const carry = painter.createProgram(CARRY);
  const show = painter.createProgram(SHOW);
  const words = painter.createTexture();
  painter.upload(words, null);

  const { canvas } = painter;
  let width = 0;
  let height = 0;
  let aspect = 1;
  let air: Target[] = [];
  let press: Target[] = [];
  let spill: Target | null = null;
  let carried: Target[] = [];

  let pushes: Push[] = [];
  let release: Release | null = null;
  let light = daylight(new Date());
  let dawn = false;
  let warm = 0;
  // The page opens out of white fog.
  let shut = 1;
  let wild = 0;
  let veil = 0;
  let breath = RESTING_BREATH;
  let writing = 0;
  let pace = 1;
  /** Steps still needed before the first picture has any fog in it. */
  let filling = 0;

  let frame = 0;
  let last = 0;

  const resize = () => {
    // A phone's keyboard makes the page shorter. The fog stays as it was.
    const nextWidth = window.innerWidth;
    const nextHeight =
      nextWidth === width
        ? Math.max(height, window.innerHeight)
        : window.innerHeight;
    if (nextWidth === width && nextHeight === height) return;
    width = nextWidth;
    height = nextHeight;
    aspect = width / height;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    for (const target of [...air, ...press, ...carried]) painter.release(target);
    if (spill) painter.release(spill);
    const box = (longest: number): [number, number] =>
      aspect < 1
        ? [Math.max(2, Math.round(longest * aspect)), longest]
        : [longest, Math.max(2, Math.round(longest / aspect))];
    const small = box(192);
    const large = box(1050);
    air = [painter.createTarget(...small, 2), painter.createTarget(...small, 2)];
    press = [painter.createTarget(...small, 1), painter.createTarget(...small, 1)];
    spill = painter.createTarget(...small, 1);
    carried = [
      painter.createTarget(...large, 2),
      painter.createTarget(...large, 2),
    ];
    filling = 3;
  };

  const push = (next: Push) => {
    if (pushes.length < MAX_PUSHES && !prefersReducedMotion()) pushes.push(next);
  };

  const step = (t: number, dt: number, pour: number, fade: number) => {
    if (!spill) return;
    const cell = [1 / air[0].width, 1 / air[0].height];
    const at = new Float32Array(MAX_PUSHES * 4);
    const by = new Float32Array(MAX_PUSHES * 4);
    pushes.forEach(({ x, y, size, part = 0, moveX = 0, moveY = 0, burst = 0 }, i) => {
      at.set([x / height, 1 - y / height, size, part], i * 4);
      by.set([moveX, -moveY, burst, 0], i * 4);
    });
    pushes = [];

    painter.draw(
      flow,
      {
        air: air[0].texture, carried: carried[0].texture,
        cell, dt, t, aspect, wild, pace, at, push: by,
      },
      air[1],
    );
    air.reverse();
    painter.draw(divergence, { air: air[0].texture, cell }, spill);
    for (let i = 0; i < PRESSURE_STEPS; i++) {
      painter.draw(
        pressure,
        { pressure: press[0].texture, divergence: spill.texture, cell },
        press[1],
      );
      press.reverse();
    }
    painter.draw(
      relax,
      { pressure: press[0].texture, air: air[0].texture, cell },
      air[1],
    );
    air.reverse();
    painter.draw(
      carry,
      {
        air: air[0].texture, carried: carried[0].texture, words,
        cell: [1 / carried[0].width, 1 / carried[0].height],
        dt, t, aspect, pour, fade, at,
        fill: filling > 0 ? 30 : 0.22,
        spread: 0.02 + wild * 0.6,
      },
      carried[1],
    );
    carried.reverse();
  };

  const paint = (t: number, crisp: number) =>
    painter.draw(show, {
      carried: carried[0].texture, words, crisp, veil, breath, aspect,
      warm: smooth(warm),
      shut: smooth(shut),
      shade: [...light.shade, 1],
      sky: [...light.sky, 1],
      t: t % 7,
    });

  /** How dark the words are drawn before they turn to ink. */
  const crispness = () =>
    release && !release.poured
      ? release.picture.opacity +
        (1 - release.picture.opacity) * clamp(release.time / POUR_AT)
      : 0;

  /** The picture is only needed until its words have turned to ink. */
  const wipePicture = () => {
    if (release) release.picture.canvas.width = 0;
    painter.upload(words, null);
  };

  /** Leaves the still gradient behind. The letter must go all the same. */
  const giveUp = () => {
    shared = null;
    cancelAnimationFrame(frame);
    canvas.remove();
    const onDone = release?.onDone;
    release = null;
    onDone?.();
  };
  // The browser can take the graphics card away at any time.
  canvas.addEventListener("webglcontextlost", giveUp);

  const beat = (now: number) => {
    frame = requestAnimationFrame(beat);
    const seconds = last ? (now - last) / 1000 : 0.016;
    last = now;
    const dt = clamp(seconds, 0.004, 0.034);
    const still = prefersReducedMotion();
    // A still page is only painted again when its light changes.
    if (still && filling <= 0 && warm === Number(dawn) && shut === 0) return;

    if (!painter.watch(Math.min(0.1, seconds))) {
      giveUp();
      return;
    }
    painter.fit(width, height, MAX_PIXEL_RATIO);
    const t = still ? 8 : now / 1000;

    let pour = 0;
    let fade = 2.4;
    if (release) {
      release.time += dt;
      const { time } = release;
      pour = !release.poured && time > POUR_AT ? 1 : 0;
      if (pour) release.poured = true;
      wild = ramp(time, 0.2, 2.4) * 0.9;
      fade = 0.04 + ramp(time, 1.7, 4.2) * 1.8;
      veil = ramp(time, 0.4, 2.4) * 0.35;
    } else {
      wild = Math.max(0, wild - dt * 0.7);
      veil = Math.max(0, veil - dt * 0.2);
    }

    // The fog moves with the writing and settles in the pauses.
    writing = Math.max(0, writing - dt / 2.4);
    pace += (0.4 + 1.9 * writing - pace) * Math.min(1, dt * 1.6);
    light = towards(light, daylight(new Date()), Math.min(1, dt * 1.4));

    const inBreath = t % BREATH;
    const lungs =
      inBreath < BREATH_IN
        ? smooth(inBreath / BREATH_IN)
        : 1 - smooth((inBreath - BREATH_IN) / (BREATH - BREATH_IN));
    breath += ((still ? RESTING_BREATH : lungs) - breath) * Math.min(1, dt * 3);

    const warming = dawn || (release !== null && release.time > WARM_FROM);
    warm = clamp(warm + (warming ? dt / 2.8 : -dt / 2.2));
    shut = still ? 0 : Math.max(0, shut - dt / 2.6);

    if (!still || filling > 0) {
      step(t, dt, pour, fade);
      filling--;
    }
    if (pour) wipePicture();
    paint(t, crispness());

    if (release && release.time > DURATION) {
      const { onDone } = release;
      release = null;
      onDone();
    }
  };

  return {
    canvas,
    get size() {
      return { width, height };
    },

    start(host: HTMLElement) {
      host.prepend(canvas);
      resize();
      window.addEventListener("resize", resize);
      last = 0;
      frame = requestAnimationFrame(beat);
      return () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", resize);
        canvas.remove();
      };
    },

    /** Morning light stays on while the closing words are up. */
    setDawn(value: boolean) {
      dawn = value;
    },

    /** A touch pushes the fog aside in a soft ring. */
    touch(x: number, y: number) {
      push({ x, y, size: 0.004, part: 0.55, burst: 0.34 });
    },

    stir(x: number, y: number, dx: number, dy: number, seconds: number) {
      const k = 0.55 / Math.max(0.008, seconds) / height;
      push({
        x, y,
        size: 0.0045,
        part: 0.22,
        moveX: clamp(dx * k, -1.4, 1.4),
        moveY: clamp(dy * k, -1.4, 1.4),
      });
    },

    /** Holding the button draws the fog in towards it. */
    gather(x: number, y: number, amount: number) {
      push({ x, y, size: 0.05, burst: -0.045 * amount });
    },

    /** Someone is writing, and the newest letter is here. */
    write(x: number, y: number) {
      writing = Math.min(1, writing + 0.34);
      push({
        x, y,
        size: 0.006,
        burst: 0.1,
        moveX: between(-0.06, 0.06),
        moveY: between(-0.08, 0),
      });
    },

    /** Takes a picture of the words, never the words. Returns a cancel function. */
    release(picture: LetterPicture, onDone: () => void) {
      release = { time: 0, poured: false, picture, onDone };
      painter.upload(words, picture.canvas);
      // Paint now, so the words do not blink out for a frame.
      paint(last / 1000, crispness());
      return () => {
        if (release?.picture !== picture) return;
        release = null;
        painter.upload(words, null);
      };
    },
  };
}

/** One fog for the whole visit, so changing page or language never resets it. */
let shared: Fog | null | undefined;

export const getFog = () => shared ?? null;

export function openFog(): Fog | null {
  if (shared === undefined) {
    try {
      shared = createFog();
    } catch {
      shared = null;
    }
  }
  return shared;
}
