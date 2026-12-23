import type { LetterPicture } from "../../model/unsent.store";
import { between, clamp, curve, smooth, span } from "../math";
import { prefersReducedMotion } from "../motion";
import { LAMPLIGHT, lookOutside, type Light, sunNow, useSky } from "../sky";
import { flyAway, LIFE } from "./birds";
import type { CatPose } from "./cat";
import { createSunGlow } from "./daylight";
import { createDoodles } from "./doodles";
import { drawFriends, FRIENDS } from "./friends";
import { drawGarden, drawLampPost, drawTree, GARDEN, MIDDLE, RISES } from "./garden";
import { drawLeaves, dropLeaf } from "./leaves";
import { createMeadow } from "./meadow";
import { drawLampLit, drawMoth, drawSleep, drawSpecks, drawStars } from "./night";
import { createOpening, type Moment, type Opening } from "./opening";
import { createPencil, newSheet, type Pencil, showPaper, type Style } from "./pencil";
import { createShadow } from "./shadow";
import { drawButterfly, drawFirefly, drawFlyingBird, drawSittingBird } from "./visitors";

/** Phones have finer screens, and fewer pixels to fill. */
const MAX_PIXEL_RATIO = { phone: 3, wide: 2 };
const PHONE = 700;
/** Drawings a second at rest, for the page and for the people on it. */
const PAGE_RATE = 30;
const PEOPLE_RATE = 20;
/** Milliseconds after the last key before the heads drift apart again. */
const LISTENS = 900;
/** Seconds into a release before one friend leans on the other. */
const COMFORT = 2.4;
/** Seconds between two looks at where the sun is. */
const SUN_MOVES = 20;
/** Seconds one picture takes to turn into the next. */
const DUSK_FALLS = 1.3;
const CUTS = 0.5;
/** Seconds the cat looks at someone who touched it. */
const CAT_LOOKS = 2.7;
const LONG_AGO = -99;
/** Where a bird sits on the back of the bench, and how long it flies there and away. */
const PERCH = [203, 101] as const;
const GUEST_FLIES = 2.6;
const GUEST_LEAVES = 2;

export interface Scene {
  /** Someone is writing, so the friends lean closer. The pencil is at `x`. */
  write: (x?: number) => void;
  /** The cat's ear moves. */
  flick: () => void;
  /** How far the button has been held, from 0 to 1. */
  hold: (amount: number) => void;
  /** How far down the page the words reach. What they cover steps back. */
  setWords: (bottom: number | null) => void;
  /** One friend rests on the other once the letter has gone. */
  setTogether: (together: boolean) => void;
  /** The words fly away. Returns a way to stop early. */
  release: (picture: LetterPicture, onDone: () => void) => () => void;
  /**
   * Plays the opening, which ends in `name`. Returns false when there is no
   * room for it. `onInvite` runs when the question may show, and `onCut` when
   * someone starts to write before that is over.
   */
  open: (name: HTMLElement, on: { onInvite: () => void; onCut: () => void }) => boolean;
}

let current: Scene | null = null;

/** The scene on the page now, if this browser can draw one. */
export const getScene = () => current;

const WIDE_AWAKE = { eyes: [0, 0], wink: false } as const;
const ALL_GROWN = { leaves: 1, flowers: 1 };

/**
 * Draws the friends where `bench` sits, what stands around them, and
 * everything that flies past. The sun shines from `sky`, under the drawing,
 * and touches on `page` are answered. Returns a way to stop, or null when the
 * browser cannot draw.
 */
export function startScene(
  canvas: HTMLCanvasElement,
  { bench, sky, page }: { bench: HTMLElement; sky: HTMLElement; page: HTMLElement },
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  lookOutside();
  const still = prefersReducedMotion();
  const leaves = drawLeaves();
  const glow = createSunGlow(sky);
  const shadow = createShadow();
  const doodles = createDoodles();
  const meadow = createMeadow();

  let { night } = useSky.getState();
  let sun = sunNow();
  let ratio = 1;
  let width = 0;
  let height = 0;
  let ground = 0;
  let scale = 0;
  let people: ReturnType<typeof newSheet> | null = null;
  let garden: ReturnType<typeof newSheet> | null = null;

  let request = 0;
  let last = performance.now();
  let shown = -1;
  let posed = -1;
  let nextSun = 0;

  let typedAt = -Infinity;
  let held = 0;
  let together = false;
  let togetherAt = 0;
  let words: number | null = null;
  const touched = { left: LONG_AGO, right: LONG_AGO, cat: LONG_AGO };
  let flickedAt = LONG_AGO;
  let looksAt = 0;

  let lean = 0;
  let rest = 0;
  let breeze = 0;
  let gaze = 0;
  let facing = 0;
  /** How clearly the tree or the lamp shows. Words that reach it come first. */
  let backdrop = 1;
  let daytime = night ? 0 : 1;
  let starlight = 0;

  let falling: ReturnType<typeof dropLeaf>[] = [];
  let nextLeaf = last / 1000 + 7;
  let leaving: { draw: ReturnType<typeof flyAway>; time: number; onDone: () => void } | null =
    null;
  let guest: { time: number; leaves: number } | null = null;
  let opening: { play: Opening; onCut: () => void } | null = null;
  let moment: Moment | null = null;
  /** The picture before this one, on its way out. */
  let before: { canvas: HTMLCanvasElement; age: number; lasts: number } | null = null;

  const light = (): Light => (night ? LAMPLIGHT : sun);
  const style = (): Style => ({ night, light: light() });
  const origin = () => ({
    x: width / 2 - MIDDLE * scale,
    y: ground - FRIENDS.feet * scale + 5,
  });
  /** Only where there is room, which a phone with its keyboard up has not. */
  const hasRoom = () => people !== null;

  const catNow = (time: number): CatPose => {
    const flick = time - flickedAt < 0.28;
    if (moment)
      return { facing, gaze: 0, eyes: moment.eyes, wink: moment.wink, flick: moment.flick || flick };
    const often = night ? 8.3 : 7.3;
    return {
      ...WIDE_AWAKE,
      facing,
      gaze,
      wink: time % 2.2 < 0.16 || Math.abs(time - touched.cat - 1.75) < 0.1,
      flick: !still && (flick || time % often < 0.28),
    };
  };
  const sketchPeople = (pencil: Pencil, time: number) =>
    drawFriends(pencil, {
      time,
      still,
      breeze,
      rest,
      lean: lean * 0.8,
      touched: { left: time - touched.left, right: time - touched.right },
      cat: catNow(time),
    });
  const gardenPose = (time: number) => ({ time, still, breeze, ...(moment ?? ALL_GROWN) });

  const drawShadow = (time: number) => {
    const pose = gardenPose(time);
    shadow.update(light(), night, (pencil) => {
      if (night) drawLampPost(pencil);
      else drawTree(pencil, pose);
      sketchPeople(pencil, time);
    });
    if (!night && pose.leaves > 0.3) shadow.dapple(light(), pose.leaves, time, still);
    shadow.finish(light());
  };

  /** Draws everyone on sheets of their own, which the page then uses for a while. */
  const drawPose = (time: number) => {
    if (!people || !garden) return;
    const grain = night ? 0.06 : 0.16;
    people.ctx.clearRect(0, 0, FRIENDS.width, FRIENDS.height);
    sketchPeople(createPencil(people.ctx, style()), time);
    showPaper(people.ctx, grain);

    garden.ctx.clearRect(0, 0, GARDEN.width, GARDEN.height);
    garden.ctx.save();
    garden.ctx.translate(GARDEN.left, GARDEN.above);
    drawGarden(createPencil(garden.ctx, style()), gardenPose(time));
    garden.ctx.restore();
    showPaper(garden.ctx, grain);
    drawShadow(time);
  };

  /** Runs `draw` in the units of the friends. */
  const inTheirUnits = (draw: () => void, view = { x: 0, y: 0, zoom: 1 }) => {
    const { x, y } = origin();
    ctx.save();
    ctx.translate(view.x + x * view.zoom, view.y + y * view.zoom);
    ctx.scale(scale * view.zoom, scale * view.zoom);
    draw();
    ctx.restore();
  };

  /** Puts a sheet on whole pixels, so that it stays sharp. */
  const putSheet = (sheet: HTMLCanvasElement, x: number, y: number) =>
    ctx.drawImage(
      sheet,
      Math.round(x * ratio) / ratio, Math.round(y * ratio) / ratio,
      sheet.width / ratio, sheet.height / ratio,
    );

  const paintLamp = (time: number, lit: number, alpha: number) => {
    const { x, y } = origin();
    const moving = still ? null : time;
    drawLampLit(ctx, { x, y, scale, width, height }, { lit, alpha, time: moving });
    if (still) return;
    inTheirUnits(() => {
      drawMoth(ctx, time, lit * alpha);
      drawSleep(ctx, time, 1);
    });
  };

  const paintUsual = (time: number) => {
    if (!people || !garden) return;
    const { x, y } = origin();
    const fresh = before ? smooth(clamp(before.age / before.lasts)) : 1;
    ctx.globalAlpha = fresh * backdrop;
    putSheet(garden.canvas, x - GARDEN.left * scale, y - GARDEN.above * scale);
    inTheirUnits(() => shadow.lay(ctx, light().shadow.strength * fresh));
    ctx.globalAlpha = fresh;
    putSheet(people.canvas, x, y);
    ctx.globalAlpha = 1;
    if (guest && guest.time > GUEST_FLIES && !guest.leaves) {
      const since = guest.time - GUEST_FLIES;
      inTheirUnits(() => {
        ctx.translate(...PERCH);
        drawSittingBird(ctx, since, night);
      });
    }
    if (night) paintLamp(time, fresh, backdrop);
    if (before) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-over";
      ctx.globalAlpha = 1 - fresh;
      ctx.drawImage(before.canvas, 0, 0, width, height);
      ctx.restore();
    }
  };

  /** Up close, everything is drawn straight on the page so that it stays sharp. */
  const paintOpening = (time: number, play: Opening, { view, lit, sleep, visitor }: Moment) => {
    const { x, y } = origin();
    const from = { x: view.x + x * view.zoom, y: view.y + y * view.zoom };
    inTheirUnits(() => {
      const pencil = createPencil(ctx, style());
      if (view.zoom < 5) {
        drawGarden(pencil, gardenPose(time));
        drawShadow(time);
        shadow.lay(ctx, light().shadow.strength * smooth(clamp((5 - view.zoom) / 2.5)));
      }
      sketchPeople(pencil, time);
    }, view);
    showPaper(ctx, night ? 0.045 : 0.16, {
      x: from.x * ratio,
      y: from.y * ratio,
      zoom: view.zoom,
    });
    if (night)
      drawLampLit(
        ctx,
        { ...from, scale: scale * view.zoom, width, height },
        { lit, alpha: 1, time },
      );
    inTheirUnits(() => {
      if (night) drawSleep(ctx, time, sleep);
      if (!visitor) return;
      if (night) drawFirefly(ctx, visitor, time);
      else drawButterfly(ctx, visitor);
    }, view);
    play.drawFlock(ctx);
  };

  const paint = (time: number, dt: number) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const lit = moment?.lit ?? 1;
    glow.show(smooth(daytime) * lit, still ? null : time);
    if (opening && moment) paintOpening(time, opening.play, moment);
    else paintUsual(time);
    if (guest) paintGuest(guest);
    drawStars(ctx, width, height, starlight * (moment?.stars ?? 1), still ? null : time);
    if (!still && hasRoom()) drawSpecks(ctx, { width, height, ground, night }, time, lit);
    falling = falling.filter((fall) => fall(ctx, time, dt, ground));
    doodles.paint(ctx, dt);
    if (hasRoom()) meadow.paint(ctx, { width, height, ground, scale, night }, held, dt);
    leaving?.draw(ctx, leaving.time, width);
  };

  /** One bird of the flock comes back, sits with them, and later goes on. */
  const paintGuest = ({ time, leaves }: { time: number; leaves: number }) => {
    if (time > GUEST_FLIES && !leaves) return;
    const { x, y } = origin();
    const perch = { x: x + PERCH[0] * scale, y: y + PERCH[1] * scale - 5 };
    const gone = clamp(leaves / GUEST_LEAVES);
    const came = clamp(time / GUEST_FLIES);
    const at = leaves ? gone * gone : 1 - (1 - came) ** 1.7;
    const place = leaves
      ? {
          x: curve(perch.x, perch.x + 40, perch.x + width * 0.2, width + 40, at),
          y: curve(perch.y, perch.y - 80, height * 0.3, height * 0.05, at),
        }
      : {
          x: curve(width * 1.05, width * 0.8, perch.x + width * 0.18, perch.x, at),
          y: curve(height * 0.04, height * 0.12, perch.y - height * 0.16, perch.y, at),
        };
    const alpha = leaves ? 1 - smooth(span(gone, 0.7, 1)) : smooth(clamp(came * 5));
    drawFlyingBird(
      ctx,
      { ...place, size: 8 * scale, open: 1, beat: time * 8, effort: 0.9, alpha, line: 1.5 },
      night,
    );
  };

  const setBefore = (lasts: number) => {
    if (still || !canvas.width) return;
    const { canvas: copy, ctx: onCopy } = newSheet(canvas.width, canvas.height, 1);
    onCopy.drawImage(canvas, 0, 0);
    before = { canvas: copy, age: 0, lasts };
  };

  const cut = () => {
    if (!opening) return;
    const { play, onCut } = opening;
    if (hasRoom()) setBefore(CUTS);
    play.finish();
    opening = moment = null;
    facing = 0;
    posed = -1;
    onCut();
  };

  /** Where the tree or the lamp stands, words come first. */
  const backdropFor = () => {
    if (words === null) return 1;
    const top = ground - (night ? RISES.night : RISES.day) * scale;
    return 1 - 0.7 * smooth(span(words, top - 14, top + 46));
  };

  /** Follows the layout, which decides whether there is room for a bench. */
  const place = () => {
    const was = [canvas.width, canvas.height, ground, scale].join();
    const resized = width !== canvas.clientWidth || height !== canvas.clientHeight;
    if (resized && opening) cut();
    if (resized) before = null;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(
      window.devicePixelRatio || 1,
      width < PHONE ? MAX_PIXEL_RATIO.phone : MAX_PIXEL_RATIO.wide,
    );
    const room = bench.offsetHeight;
    ground = room ? bench.offsetTop + room - 2 : height + 10;
    scale = Math.min(1.5, room / FRIENDS.feet, width / FRIENDS.width);

    const wide = Math.round(width * ratio);
    const tall = Math.round(height * ratio);
    if (canvas.width !== wide || canvas.height !== tall) {
      canvas.width = wide;
      canvas.height = tall;
    }
    if (resized) glow.draw(sun, width, height);
    const sharp = Math.round(FRIENDS.width * scale * ratio);
    if (!room) {
      people = garden = null;
    } else if (people?.canvas.width !== sharp) {
      people = newSheet(FRIENDS.width, FRIENDS.height, scale * ratio);
      garden = newSheet(GARDEN.width, GARDEN.height, scale * ratio);
    }
    if (still) {
      backdrop = backdropFor();
      starlight = night ? 1 : 0;
      daytime = night ? 0 : 1;
    }
    // Several things ask at once while the page loads. One drawing is enough.
    const same = was === [canvas.width, canvas.height, ground, scale].join();
    if (same && !resized && !still) return;
    const now = performance.now() / 1000;
    if (!opening) drawPose(now);
    paint(now, 0);
  };

  const moveSun = () => {
    sun = sunNow();
    glow.draw(sun, width, height);
    posed = -1;
  };

  const frame = (now: number) => {
    request = requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    const time = now / 1000;
    last = now;

    const toward = (value: number, goal: number, pace: number) =>
      value + (goal - value) * Math.min(1, dt * pace);
    const listening = now - typedAt < LISTENS;
    lean = toward(lean, listening ? 1 : 0, listening ? 2.2 : 0.6);
    breeze = toward(breeze, leaving ? 1 : held * 1.1, 0.9);
    const comfort = together || (leaving !== null && leaving.time > COMFORT);
    rest = clamp(rest + dt * (comfort ? 0.3 : -0.5));
    gaze = toward(gaze, looksAt, 2.4);
    backdrop = toward(backdrop, backdropFor(), 2);
    daytime = clamp(daytime + (night ? -dt : dt) / 1.2);
    starlight = toward(starlight, night ? (words === null && !leaving ? 1 : 0.2) : 0, 1.6);
    const faces = moment ? moment.faces : time - touched.cat < CAT_LOOKS;
    facing = clamp(facing + (faces ? dt : -dt) / 0.55);

    if (time > nextSun) {
      if (nextSun && !night) moveSun();
      nextSun = time + SUN_MOVES;
    }
    if (!leaving && !night && !opening && time > nextLeaf) {
      nextLeaf = time + between(14, 22);
      if (hasRoom()) {
        const { x, y } = origin();
        falling.push(
          dropLeaf(leaves, { x: x + between(-90, 60) * scale, y: y - between(0, 70) * scale }),
        );
      }
    }
    if (leaving) leaving.time += dt;
    if (together && !guest && hasRoom() && time - togetherAt > 1.5)
      guest = { time: 0, leaves: 0 };
    if (guest) {
      guest.time += dt;
      if (!together) guest.leaves += dt;
      if (guest.leaves > GUEST_LEAVES) guest = null;
    }

    if (opening) {
      moment = opening.play.advance(dt);
      if (opening.play.over) {
        opening.play.finish();
        opening = moment = null;
        nextLeaf = time + 7;
        facing = 0;
        posed = -1;
      }
    }

    // People at rest need far fewer drawings than something in the air.
    const answering = time - Math.max(touched.cat, touched.left, touched.right) < 3.5;
    const lively = lean > 0.05 || (rest > 0 && rest < 1) || answering;
    const pose = Math.floor(time * (lively ? PAGE_RATE : PEOPLE_RATE));
    const next = Math.floor(time * PAGE_RATE);
    const moves =
      opening || before || leaving || guest || falling.length || doodles.any ||
      meadow.any || held || lively;
    if (moves || next !== shown) {
      shown = next;
      if (!opening && pose !== posed) {
        posed = pose;
        drawPose(time);
      }
      if (before) before.age += dt;
      paint(time, dt);
      if (before && before.age >= before.lasts) before = null;
    }

    if (leaving && leaving.time > LIFE) {
      const { onDone } = leaving;
      leaving = null;
      onDone();
    }
  };

  /* --- Small things that answer a touch ---------------------------------- */

  const isPaper = ({ target }: Event) =>
    target instanceof Element &&
    !target.closest("a, button, textarea, .closing-words") &&
    !leaving;
  const whoIsAt = ({ clientX, clientY }: MouseEvent) => {
    if (!hasRoom()) return null;
    const from = origin();
    const x = (clientX - from.x) / scale;
    const y = (clientY - from.y) / scale;
    const [left, top] = night ? [230, 132] : [236, 80];
    if (x > left && x < 306 && y > top && y < 180) return "cat";
    if (x > 70 && x < 137 && y > 6 && y < 136) return "left";
    if (x >= 137 && x < 200 && y > 18 && y < 136) return "right";
    return null;
  };
  const heartAt = (x: number, y: number) => {
    const from = origin();
    doodles.heart(from.x + x * scale, from.y + y * scale);
  };

  const onPress = (event: PointerEvent) => {
    if (opening || event.button || !isPaper(event)) return;
    const now = performance.now() / 1000;
    const who = whoIsAt(event);
    if (!who) return doodles.draw(event.clientX, event.clientY);
    touched[who] = now;
    if (who === "cat") {
      flickedAt = now;
      heartAt(280, night ? 122 : 78);
    } else if (Math.abs(touched.left - touched.right) < 4) {
      // Both of them, one after the other.
      heartAt(134, 8);
    }
  };
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    looksAt = clamp((event.clientX - origin().x - 200 * scale) / 260, -1, 1);
    page.style.cursor = isPaper(event) && whoIsAt(event) ? "pointer" : "";
  };
  /** A press on the paper does not take the letter's focus away. */
  const onMouseDown = (event: MouseEvent) => {
    if (isPaper(event)) event.preventDefault();
  };

  const scene: Scene = {
    write(x) {
      if (x === undefined) {
        cut();
        typedAt = performance.now();
      } else if (performance.now() - typedAt < LISTENS) {
        looksAt = clamp((x - origin().x - 200 * scale) / 200, -1, 1);
      }
    },
    flick() {
      flickedAt = performance.now() / 1000;
    },
    hold(amount) {
      held = amount;
    },
    setWords(bottom) {
      if (words === bottom) return;
      words = bottom;
      if (still) place();
    },
    setTogether(value) {
      together = value;
      togetherAt = performance.now() / 1000;
      if (!still) return;
      rest = value ? 1 : 0;
      place();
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
    open(name, { onInvite, onCut }) {
      if (still || opening || !hasRoom()) return false;
      const stage = { width, height, ground, scale, night };
      opening = { play: createOpening(stage, name, onInvite), onCut };
      moment = opening.play.advance(0);
      before = null;
      falling = [];
      return true;
    },
  };

  const forgetSky = useSky.subscribe((state) => {
    if (state.night === night) return;
    cut();
    setBefore(DUSK_FALLS);
    ({ night } = state);
    falling = [];
    touched.cat = LONG_AGO;
    moveSun();
    if (still) place();
  });

  const sizes = new ResizeObserver(place);
  sizes.observe(canvas);
  sizes.observe(bench);
  void document.fonts.ready.then(() => {
    if (current === scene) place();
  });
  if (!still) {
    request = requestAnimationFrame(frame);
    page.addEventListener("pointerdown", onPress);
    page.addEventListener("pointermove", onMove);
    page.addEventListener("mousedown", onMouseDown);
  }
  place();
  current = scene;

  return () => {
    cancelAnimationFrame(request);
    sizes.disconnect();
    forgetSky();
    glow.remove();
    opening?.play.finish();
    page.removeEventListener("pointerdown", onPress);
    page.removeEventListener("pointermove", onMove);
    page.removeEventListener("mousedown", onMouseDown);
    if (current === scene) current = null;
  };
}
