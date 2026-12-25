import type { LetterPicture } from "../../model/unsent.store";
import { clamp, smooth, span } from "../math";
import { prefersReducedMotion } from "../motion";
import { lookOutside, useSky } from "../sky";
import { flyAway, LIFE } from "./birds";
import { drawButterfly, stepButterfly } from "./butterfly";
import { CAT_SIZE, EIGHTH, flickEar, isLying, poke, stepCat } from "./cat";
import { drawCat } from "./cat-drawing";
import { createDoodles } from "./doodles";
import {
  drawCrown,
  drawFlower,
  drawPetals,
  dropPetal,
  grown,
  PLANTED,
  stepGarden,
} from "./garden";
import { drawGuest, invite, isFlying, stepGuest } from "./guest";
import { newLife } from "./life";
import { createMeadow, type View } from "./meadow";
import { drawLamplight, drawSleep, drawStars } from "./night";
import { createOpening, type Cue, drawNearCat, type Opening } from "./opening";
import { comeCloser, drawPair, stepPair } from "./pair";
import { newSheet } from "./pencil";
import {
  draw,
  drawRound,
  dropSheet,
  EMPTY_SHEETS,
  hasSheets,
  loadSheets,
  SHEETS,
  warmSheets,
} from "./pictures";
import { at, BULB, CAT_HOME, GROUND, HEADS, nearness, PERCH, WIDTH } from "./place";
import { blow, stepWind } from "./wind";

/** Phones have finer screens, and fewer pixels to fill. */
const MAX_PIXEL_RATIO = { phone: 3, wide: 2 };
const PHONE = 700;
/** Drawings a second while nothing moves far. */
const CALM_RATE = 30;
/** Seconds one picture takes to turn into the next, and to appear at first. */
const DUSK_FALLS = 1.6;
const APPEARS = 0.8;
/** Where the tree starts in the drawing. */
const CROWN = 146;
/** Seconds into a release before one friend leans on the other. */
const COMFORT = 2.4;
/** Milliseconds before asking again for drawings that did not come. */
const ASKS_AGAIN = 8000;

export interface Scene {
  /** Everything the opening shows has arrived. Never fails, but may never come. */
  ready: Promise<void>;
  /** Someone is writing, so the friends lean closer. */
  write: () => void;
  /** The cat's ear moves. */
  flick: () => void;
  /** How far the button has been held, from 0 to 1. */
  hold: (amount: number) => void;
  /** There is something to let go, so what a hold shows can be got ready. */
  expectHold: () => void;
  /** How far down the page the words reach. What they cover steps back. */
  setWords: (bottom: number | null) => void;
  /** One friend rests on the other once the letter has gone. */
  setTogether: (together: boolean) => void;
  /** The words fly away. Returns a way to stop early. */
  release: (picture: LetterPicture, onDone: () => void) => () => void;
  /**
   * Plays the opening, which ends in `name`. Returns false when there is no
   * room for it, or no drawings yet. `onInvite` runs when the question may
   * show, `onCue` when there is something to hear, and `onCut` when something
   * ends it before that is over.
   */
  open: (
    name: HTMLElement,
    on: { onInvite: () => void; onCue: (cue: Cue) => void; onCut: () => void },
  ) => boolean;
  /** Keeps everyone out of sight until the opening, or until this is called again. */
  setVeiled: (veiled: boolean) => void;
  /** Whether the opening could play now. */
  canOpen: () => boolean;
}

let current: Scene | null = null;

/** The scene on the page now, if this browser can draw one. */
export const getScene = () => current;

/**
 * Draws the friends where `bench` sits, what stands around them, and
 * everything that flies past. Touches on `page` are answered. When it is
 * `empty` the friends are not there, and the cat has the place to itself.
 * Returns a way to stop, or null when the browser cannot draw.
 */
export function startScene(
  canvas: HTMLCanvasElement,
  { bench, page, empty = false }: { bench: HTMLElement; page: HTMLElement; empty?: boolean },
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  lookOutside();
  const still = prefersReducedMotion();
  const life = newLife();
  const doodles = createDoodles();
  const meadow = createMeadow();

  let { night } = useSky.getState();
  /** Whether it is dark in the drawing, from 0 to 1. It follows `night`. */
  let dark = night ? 1 : 0;
  let ratio = 1;
  let view: View = { left: 0, top: 0, scale: 0, width: 0, height: 0 };

  let request = 0;
  let last = performance.now();
  let shown = -1;
  let stopped = false;
  let retry: ReturnType<typeof setTimeout> | undefined;

  /** How clearly the scene shows, once its drawings are here. */
  let presence = 0;
  let veiled = false;
  let held = 0;
  let together = false;
  let words: number | null = null;
  /** How clearly the tree or the lamp shows. Words that reach it come first. */
  let backdrop = 1;
  let starlight = night ? 1 : 0;
  let spare: ReturnType<typeof newSheet> | null = null;

  let leaving: { draw: ReturnType<typeof flyAway>; time: number; onDone: () => void } | null =
    null;
  let opening: { play: Opening; onCut: () => void } | null = null;

  if (still) {
    // As if they had been here for a while.
    Object.assign(life.cat, { state: "sit", angle: -3 * EIGHTH });
    life.pair.state = "on";
    life.guest.state = "sits";
  }

  const sheetsOf = (night: boolean) => (empty ? EMPTY_SHEETS : SHEETS)[night ? "night" : "day"];
  const isHere = () => hasSheets(sheetsOf(night).now);
  /** Only where there is room, which a phone with its keyboard up has not. */
  const hasRoom = () => view.scale > 0;

  /* --- Drawing ----------------------------------------------------------- */

  /** Runs `paint` more faintly than everything around it. */
  const faded = (alpha: number, paint: () => void) => {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    paint();
    ctx.restore();
  };

  /** Everything on the ground, from far to near, in the units of the drawing. */
  const drawGrounds = (night: boolean) => {
    const seen = grown(life, 3.15, 1.25);
    const catNearness = nearness(night ? CAT_HOME : life.cat);

    meadow.drawGrass(ctx, view, life, night);
    faded(night ? life.lamp : grown(life, 3.2, 1.9), () => {
      if (empty) draw(ctx, night ? "empty-ground-n" : "empty-ground-d");
      else draw(ctx, night ? "ground-n" : "gd0");
    });
    meadow.drawFlowers(ctx, view, life, night, ({ behind }) => behind);
    faded(seen, () => {
      faded(backdrop, () => draw(ctx, night ? "lamp" : "trunk0"));
      if (empty) draw(ctx, night ? "empty-bench-n" : "empty-bench-d");
      else drawPair(ctx, life.pair, night);
      if (night) draw(ctx, "bird-n");
      else if (!isFlying(life.guest)) drawGuest(ctx, life.guest);
    });
    if (!night) faded(backdrop, () => drawCrown(ctx, life));

    const drawFront = (nearer: boolean) => {
      for (const flower of PLANTED)
        if (flower.near > catNearness === nearer) drawFlower(ctx, life, flower, night);
      meadow.drawFlowers(
        ctx, view, life, night,
        ({ behind, near }) => !behind && near > catNearness === nearer,
      );
    };
    drawFront(false);
    if (life.opening !== null) {
      drawNearCat(ctx, life, night);
    } else if (night) {
      const [x, y] = at(CAT_HOME.x, 0, CAT_HOME.z);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(CAT_SIZE, CAT_SIZE);
      ctx.translate(-x, -y);
      drawRound(ctx, "cat-n", still ? 0 : life.time / 5.8);
      ctx.restore();
    } else {
      drawCat(ctx, life);
    }
    drawFront(true);
  };

  const drawDay = () => {
    drawGrounds(false);
    drawPetals(ctx, life.garden);
    if (isFlying(life.guest)) drawGuest(ctx, life.guest);
    drawButterfly(ctx, life);
  };

  const drawNight = () => {
    drawGrounds(true);
    if (life.lamp < 1) {
      // Before the lamp is on, everything sinks into the dark.
      ctx.save();
      ctx.resetTransform();
      ctx.globalCompositeOperation = "source-atop";
      const depth = 0.36 + 0.24 * grown(life, 3.15, 1.25);
      ctx.fillStyle = `rgb(33 40 68 / ${depth * (1 - life.lamp)})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    faded(backdrop, () => drawLamplight(ctx, life));
    if (life.opening === null && !still) drawSleep(ctx, life.time);
  };

  const inItsUnits = (paint: () => void) => {
    ctx.save();
    ctx.translate(view.left, view.top);
    ctx.scale(view.scale, view.scale);
    paint();
    ctx.restore();
  };

  /** While dusk falls, both pictures are there. The later one goes over the other. */
  const drawUsual = () => {
    const alpha = smooth(presence);
    if (dark === 0 || dark === 1) {
      inItsUnits(() => faded(alpha, dark ? drawNight : drawDay));
      return;
    }
    const { width, height } = canvas;
    if (spare?.canvas.width !== width || spare.canvas.height !== height)
      spare = newSheet(width, height, 1);
    const paper = spare;
    const keep = () => {
      paper.ctx.clearRect(0, 0, width, height);
      paper.ctx.drawImage(canvas, 0, 0);
      ctx.save();
      ctx.resetTransform();
      ctx.clearRect(0, 0, width, height);
      ctx.restore();
    };
    const amount = smooth(dark);
    inItsUnits(drawDay);
    keep();
    inItsUnits(drawNight);
    ctx.save();
    ctx.resetTransform();
    // Fades what is there, and adds the other one.
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = `rgb(0 0 0 / ${amount * alpha})`;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = (1 - amount) * alpha;
    ctx.drawImage(paper.canvas, 0, 0);
    ctx.restore();
  };

  const paint = (dt: number) => {
    const { width, height } = view;
    const time = still ? null : life.time;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (hasRoom()) {
      if (opening) opening.play.paint(ctx, night ? drawNight : drawDay);
      else if (presence > 0) drawUsual();
    }
    drawStars(ctx, width, height, starlight * grown(life, 3, 2), time);
    doodles.paint(ctx, dt);
    if (hasRoom()) meadow.drawPetals(ctx, view, night);
    leaving?.draw(ctx, leaving.time, width);
  };

  /* --- Time -------------------------------------------------------------- */

  /** Where the tree or the lamp stands, words come first. */
  const backdropFor = () => {
    if (words === null) return 1;
    const top = view.top + (night ? BULB[1] - 36 : CROWN) * view.scale;
    return 1 - 0.75 * smooth(span(words, top - 10, top + 50));
  };

  const step = (dt: number) => {
    life.time += dt;
    if (leaving) leaving.time += dt;
    const push = leaving && leaving.time < 4 ? 1.1 : held * 1.1;
    stepWind(life.wind, dt, push);
    if (!empty) stepPair(life.pair, dt, life.awake);
    if (opening) {
      stepGarden(life, dt);
      opening.play.step(dt);
      if (opening.play.over) endOpening();
    } else if (dark < 1) {
      stepCat(life, dt);
      stepButterfly(life, dt);
      stepGuest(life.guest, dt, life.awake && !night);
      stepGarden(life, dt);
    }
    if (hasRoom()) meadow.step(held, dt);

    const comfort = together || (leaving !== null && leaving.time > COMFORT);
    if (comfort) comeCloser(life.pair);
    if (together) invite(life.guest);

    const toward = (value: number, goal: number, pace: number) =>
      value + (goal - value) * Math.min(1, dt * pace);
    backdrop = toward(backdrop, backdropFor(), 2);
    starlight = toward(starlight, night ? (words === null && !leaving ? 1 : 0.2) : 0, 1.6);
    // The other picture waits for its drawings before it comes.
    if (isHere()) {
      if (!veiled) presence = clamp(presence + dt / APPEARS);
      dark = clamp(dark + (night ? dt : -dt) / DUSK_FALLS);
      if (dark === 0 || dark === 1) spare = null;
    }
  };

  const frame = (now: number) => {
    request = requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    const next = Math.floor((now / 1000) * CALM_RATE);
    const { cat, butterfly, guest, pair } = life;
    const moves =
      opening || leaving || held || meadow.any || doodles.any ||
      presence < 1 || (dark > 0 && dark < 1) ||
      (!night &&
        ((cat.state !== "sit" && !isLying(cat)) || (butterfly.here && !butterfly.rests) ||
          isFlying(guest))) ||
      pair.state === "lean" || pair.state === "back";
    // Someone who only breathes needs fewer drawings than something in the air.
    if (!moves && next === shown) return;
    shown = next;
    last = now;
    step(dt);
    paint(dt);
    if (leaving && leaving.time > LIFE) {
      const { onDone } = leaving;
      leaving = null;
      onDone();
    }
  };

  /* --- The opening ------------------------------------------------------- */

  const endOpening = () => {
    if (!opening) return;
    opening.play.finish();
    opening = null;
    presence = 1;
    const { near } = sheetsOf(night);
    if (near) dropSheet(near);
  };
  const cut = () => {
    if (!opening) return;
    const { onCut } = opening;
    endOpening();
    onCut();
  };

  /* --- Loading ----------------------------------------------------------- */

  /** First what is seen first, then the rest. Tries again if something is lost. */
  const load = async (first: boolean) => {
    const { now, near, later } = sheetsOf(night);
    clearTimeout(retry);
    life.awake = hasSheets(later);
    try {
      await loadSheets(first && near && !still ? [...now, near] : now);
      if (still) await loadSheets(later);
      if (stopped) return;
      place();
    } catch {
      retry = setTimeout(() => !stopped && load(false), ASKS_AGAIN);
      return;
    }
    if (still) return;
    void loadSheets(later).then(
      async () => {
        await warmSheets(ctx, later);
        life.awake ||= later === sheetsOf(night).later;
      },
      () => {
        // They stay as they are until it comes.
        retry = setTimeout(() => !stopped && load(false), ASKS_AGAIN);
      },
    );
  };

  /* --- Place ------------------------------------------------------------- */

  /** Follows the layout, which decides whether there is room for a bench. */
  const place = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const resized = width !== view.width || height !== view.height;
    if (resized) cut();
    ratio = Math.min(
      window.devicePixelRatio || 1,
      width < PHONE ? MAX_PIXEL_RATIO.phone : MAX_PIXEL_RATIO.wide,
    );
    const scale = bench.offsetHeight / (GROUND - HEADS);
    view = {
      width,
      height,
      scale,
      left: (width - WIDTH * scale) / 2,
      top: bench.offsetTop - HEADS * scale,
    };
    const wide = Math.round(width * ratio);
    const tall = Math.round(height * ratio);
    const blank = canvas.width !== wide || canvas.height !== tall;
    if (blank) {
      canvas.width = wide;
      canvas.height = tall;
    }
    if (still) {
      backdrop = backdropFor();
      dark = starlight = night ? 1 : 0;
      presence = isHere() ? 1 : 0;
    }
    if (still || blank) paint(0);
  };

  /* --- Small things that answer a touch ---------------------------------- */

  const isPaper = ({ target }: Event) =>
    target instanceof Element &&
    !target.closest("a, button, textarea, .closing-words") &&
    !leaving;

  type Thing = "cat" | "guest" | "pair" | "tree";
  const whatIsAt = ({ clientX, clientY }: MouseEvent): Thing | null => {
    if (!hasRoom() || !presence) return null;
    const x = (clientX - view.left) / view.scale;
    const y = (clientY - view.top) / view.scale;
    const { cat, guest } = life;
    const [catX, catY] = night
      ? at(CAT_HOME.x, 0.25, CAT_HOME.z)
      : at(cat.x, isLying(cat) ? 0.28 : 0.45, cat.z);
    const [birdX, birdY] = at(PERCH.x, PERCH.y, PERCH.z);
    if (Math.hypot(x - catX, y - catY) < 75) return "cat";
    if (!night && guest.state === "sits" && Math.hypot(x - birdX, y - birdY) < 48) return "guest";
    if (!empty && x > 370 && x < 640 && y > 220 && y < 540) return "pair";
    if (!night && x > 20 && x < 300 && y < 560) return "tree";
    return null;
  };
  const heartAt = (x: number, y: number) =>
    doodles.heart(view.left + x * view.scale, view.top + y * view.scale);

  const onPress = (event: PointerEvent) => {
    if (opening || event.button || !isPaper(event)) return;
    switch (whatIsAt(event)) {
      case "cat": {
        const { cat } = life;
        const [x, y] = night ? at(CAT_HOME.x, 0.7, CAT_HOME.z) : at(cat.x, 0.95, cat.z);
        heartAt(x, y);
        if (!night && life.awake) poke(life);
        return;
      }
      case "guest":
        life.guest.wait = 0;
        return;
      case "pair":
        heartAt(505, 215);
        return comeCloser(life.pair);
      case "tree":
        blow(life.wind, 1.3, 1.8);
        for (let i = 0; i < 12; i++) dropPetal(life.garden, Math.random() * 1.6);
        return;
      default:
        doodles.draw(event.clientX, event.clientY);
    }
  };
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    page.style.cursor = !opening && isPaper(event) && whatIsAt(event) ? "pointer" : "";
  };
  /** A press on the paper does not take the letter's focus away. */
  const onMouseDown = (event: MouseEvent) => {
    if (isPaper(event)) event.preventDefault();
  };

  const scene: Scene = {
    ready: load(true),
    write() {
      cut();
      comeCloser(life.pair);
    },
    flick() {
      flickEar(life.cat);
    },
    hold(amount) {
      held = amount;
    },
    expectHold() {
      if (!still && hasRoom()) meadow.ready(view, night);
    },
    setWords(bottom) {
      if (words === bottom) return;
      words = bottom;
      if (still) place();
    },
    setTogether(value) {
      together = value;
    },
    release(picture, onDone) {
      held = 0;
      const mine = { draw: flyAway(picture, night), time: 0, onDone };
      leaving = mine;
      if (hasRoom()) meadow.leave();
      return () => {
        if (leaving === mine) leaving = null;
      };
    },
    setVeiled(value) {
      veiled = value;
    },
    canOpen() {
      const { now, near } = sheetsOf(night);
      return !still && !opening && hasRoom() && !!near && hasSheets([...now, near]);
    },
    open(name, { onInvite, onCue, onCut }) {
      if (!scene.canOpen()) return false;
      dark = night ? 1 : 0;
      veiled = false;
      opening = { play: createOpening(life, view, night, name, { onInvite, onCue }), onCut };
      return true;
    },
  };

  const forgetSky = useSky.subscribe((state) => {
    if (state.night === night) return;
    cut();
    ({ night } = state);
    void load(false);
    if (still) place();
  });

  const sizes = new ResizeObserver(place);
  sizes.observe(canvas);
  sizes.observe(bench);
  if (!still) {
    request = requestAnimationFrame(frame);
    page.addEventListener("pointerdown", onPress);
    page.addEventListener("pointermove", onMove);
    page.addEventListener("mousedown", onMouseDown);
  }
  place();
  current = scene;

  return () => {
    stopped = true;
    clearTimeout(retry);
    cancelAnimationFrame(request);
    sizes.disconnect();
    forgetSky();
    opening?.play.finish();
    page.removeEventListener("pointerdown", onPress);
    page.removeEventListener("pointermove", onMove);
    page.removeEventListener("mousedown", onMouseDown);
    if (current === scene) current = null;
  };
}
