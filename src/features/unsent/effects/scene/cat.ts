import { between, clamp, smooth } from "../math";
import { isAround } from "./butterfly";
import { type Life, pick, TURN } from "./life";
import {
  CAT_HOME,
  distance,
  EASY_FLOWERS,
  findRoute,
  findSpot,
  FLOWERS,
  isBlocked,
  isRoomy,
  offGrass,
  PERCH,
  type Spot,
} from "./place";

/*
 * Nothing here is a script. The cat picks what to do next, and it notices the
 * butterfly, the bird and the two friends. Angles: 0 looks at us, a quarter
 * turn is right or left, and half a turn looks away.
 */

/** It is drawn from eight sides. */
export const EIGHTH = Math.PI / 4;
/** Its size next to that of the drawing. */
export const CAT_SIZE = 0.84;
/** Seconds of the movements that have drawings of their own. */
export const LASTS = {
  rise: 0.55, stretch: 1.9, sniff: 2.1, crouch: 0.62, pounce: 0.85,
  down: 0.7, lie: 0.7, getup: 0.55, rollStep: 0.13, bat: 1.25,
};
/** How far each way of lying is into rolling over. */
export const ROLLED = { loaf: 0, side: 3, belly: 6 };

export type CatState =
  | "sit" | "rise" | "stretch" | "go" | "sniff" | "pause" | "chase" | "crouch" | "pounce"
  | "watch" | "turn" | "down" | "lie" | "loaf" | "roll" | "belly" | "side" | "getup";

export interface Cat extends Spot {
  state: CatState;
  /** Seconds in this state, and until it has had enough of it. */
  since: number;
  wait: number;
  angle: number;
  speed: number;
  /** Counts steps, swings of the tail, and paddling paws. */
  stride: number;
  tail: number;
  paws: number;
  look: number;
  looksAt: "" | "butterfly" | "guest" | "somewhere";
  somewhere: number;
  nextLook: number;
  blink: number;
  nextBlink: number;
  /** A small thing it does while it sits. */
  act: "" | "lick" | "ear" | "bat";
  acted: number;
  actLasts: number;
  nextAct: number;
  leaving: boolean;
  /** Where it goes, how fast, and what for. */
  path: Spot[];
  top: number;
  then: "sit" | "loaf" | "pause" | "sniff";
  flower: number;
  /** Where it will look, and how it will rest there. */
  facing: number;
  pose: "sit" | "loaf";
  busy: number;
  /** Leaps it still has in it. */
  hunts: number;
  leapt: boolean;
  rolled: boolean;
  rollFrom: number;
  rollTo: keyof typeof ROLLED;
  eyesOpen: boolean;
  tickled: number;
  poked: boolean;
}

export const newCat = (): Cat => ({
  ...CAT_HOME,
  state: "loaf", since: 0, wait: 2.2,
  angle: EIGHTH, speed: 0, stride: 0, tail: 0, paws: 0,
  look: 0, looksAt: "butterfly", somewhere: 0, nextLook: 1.5, blink: 0, nextBlink: 2,
  act: "", acted: 0, actLasts: 0, nextAct: 9, leaving: false,
  path: [], top: 0.6, then: "sit", flower: 0,
  facing: 0, pose: "sit", busy: 0,
  hunts: 0, leapt: false,
  rolled: true, rollFrom: 0, rollTo: "loaf", eyesOpen: false, tickled: 0, poked: false,
});

export const straight = (angle: number) => ((angle + Math.PI * 3) % TURN + TURN) % TURN - Math.PI;
const nearestSide = (angle: number) => Math.round(angle / EIGHTH) * EIGHTH;
/** Which of the drawn sides shows, from 0, towards us, to 4, away. */
export const sideOf = ({ angle }: Cat) => Math.round(Math.abs(angle) / EIGHTH);

const toward = (cat: Cat, { x, z }: Spot) =>
  Math.atan2(x - cat.x + z - cat.z, z - cat.z - x + cat.x);
/** The way it looks, on the ground. */
const ahead = ({ angle }: Cat, far: number): Spot => {
  const step = Math.SQRT1_2 * far;
  return {
    x: (Math.sin(angle) - Math.cos(angle)) * step,
    z: (Math.sin(angle) + Math.cos(angle)) * step,
  };
};

export const isLying = ({ state }: Cat) =>
  state === "loaf" || state === "side" || state === "belly";

export function headOf(cat: Cat) {
  if (cat.state !== "loaf") return { x: cat.x - 0.04, y: 0.4, z: cat.z + 0.04 };
  const { x, z } = ahead(cat, 0.27);
  return { x: cat.x + x, y: 0.53, z: cat.z + z };
}

const enter = (cat: Cat, state: CatState) => Object.assign(cat, { state, since: 0, speed: 0 });

/** Turns towards `angle`, and says how much was missing. */
function turn(cat: Cat, angle: number, pace: number, dt: number) {
  const missing = straight(angle - cat.angle);
  cat.angle = straight(cat.angle + Math.sign(missing) * Math.min(Math.abs(missing), pace * dt));
  return Math.abs(missing);
}

function moveOn(cat: Cat, speed: number, dt: number) {
  const step = ahead(cat, speed * dt);
  const next = { x: cat.x + step.x, z: cat.z + step.z };
  const free = !isBlocked(next) || isBlocked(cat);
  const onGrass = !offGrass(next) || offGrass(next) < offGrass(cat);
  if (free && onGrass) Object.assign(cat, next);
}

/** Walks until it is `stop` away, and says how far it still is. */
function walk(cat: Cat, to: Spot, top: number, stop: number, dt: number) {
  const away = distance(cat, to);
  const off = turn(cat, toward(cat, to), top > 1 ? 5.4 : 3.6, dt);
  const wanted = away > stop ? Math.min(top, (away - stop) * 2.6 + 0.2) * clamp(1.3 - off) : 0;
  cat.speed += (wanted - cat.speed) * Math.min(1, dt * 5);
  if (off > 0.12 && cat.speed < 0.16) cat.speed = 0.16;
  moveOn(cat, cat.speed * (off > 1 ? 0.2 : 1), dt);
  cat.stride += (cat.speed * dt) / (0.52 * CAT_SIZE);
  return away;
}

const awayFromButterfly = ({ cat, butterfly }: Life) =>
  isAround(butterfly) ? distance(cat, butterfly) : 99;

/* --- What to do next ------------------------------------------------------- */

function goSniff(cat: Cat) {
  for (let i = 0; i < 24; i++) {
    const flower = Math.floor(Math.random() * EASY_FLOWERS);
    const angle = Math.random() * TURN;
    const spot = {
      x: FLOWERS[flower].x + Math.cos(angle) * 0.38,
      z: FLOWERS[flower].z + Math.sin(angle) * 0.38,
    };
    if (!isRoomy(spot) || FLOWERS.some((other) => distance(other, spot) < 0.2)) continue;
    Object.assign(cat, { path: findRoute(cat, spot), top: 0.55, then: "sniff", flower });
    enter(cat, "go");
    return true;
  }
  return false;
}

function wander(cat: Cat) {
  cat.hunts = 0;
  const mood = Math.random();
  if (mood < 0.24 && goSniff(cat)) return;
  cat.path = findRoute(cat, findSpot(cat, 0.8));
  cat.top = mood > 0.86 ? 1.35 : between(0.5, 0.72);
  cat.then = Math.random() < 0.62 ? "sit" : Math.random() < 0.75 ? "loaf" : "pause";
  enter(cat, "go");
}

function hunt(cat: Cat) {
  cat.hunts = 1 + Math.floor(Math.random() * 3);
  enter(cat, "chase");
}

/** Finds a side to face, turns there, and then sits or lies down. */
function rest(life: Life, pose: Cat["pose"]) {
  const { cat, butterfly } = life;
  cat.hunts = 0;
  cat.pose = pose;
  const angle =
    awayFromButterfly(life) < 2.4 && Math.random() < 0.5 ? toward(cat, butterfly)
    : Math.random() < 0.2 ? toward(cat, { x: -0.1, z: 0.1 })
    : pick([0, 1, -1, 1, -1, 2, -2, 3, -3, 4]) * EIGHTH;
  cat.facing = nearestSide(angle);
  // Mostly on its side, from where it can roll over.
  if (pose === "loaf" && Math.random() < 0.7) cat.facing = pick([1, -1, 2, -2]) * EIGHTH;
  else if (pose === "loaf" && Math.abs(straight(cat.facing)) > 3.2 * EIGHTH) cat.facing = EIGHTH;
  enter(cat, "turn");
}

/** On its feet, with nothing to do. */
function decide(life: Life) {
  const { cat, butterfly } = life;
  const near = awayFromButterfly(life);
  if ((near < 2.6 && !butterfly.rests && Math.random() < 0.62) || (near < 3 && cat.poked))
    hunt(cat);
  else if (Math.random() < 0.16 && !cat.poked) rest(life, "loaf");
  else wander(cat);
  cat.poked = false;
}

/** Blinks, and looks round at whatever is going on. */
function notice(life: Life, dt: number) {
  const { cat, butterfly, guest } = life;
  const asleep = cat.state === "loaf" && cat.since > 3.2;
  if ((cat.nextBlink -= dt) < 0) {
    cat.blink = 0.15;
    cat.nextBlink = Math.random() < 0.2 ? 0.32 : between(1.8, 4.6);
  }
  cat.blink -= dt;
  if ((cat.nextLook -= dt) < 0) {
    const mood = Math.random();
    cat.nextLook = between(0.9, 2.8);
    cat.looksAt =
      awayFromButterfly(life) < 3 && mood < 0.72 ? "butterfly"
      : guest.state !== "away" && mood < 0.5 ? "guest"
      : mood < 0.7 ? ""
      : "somewhere";
    cat.somewhere = pick([-0.9, -0.45, 0.45, 0.9]);
  }
  let to = 0;
  if (!asleep && !cat.leaving) {
    if (cat.looksAt === "butterfly" && butterfly.here)
      to = straight(toward(cat, butterfly) - cat.angle);
    else if (cat.looksAt === "guest" && guest.state !== "away")
      to = straight(toward(cat, PERCH) - cat.angle);
    else if (cat.looksAt === "somewhere") to = cat.somewhere;
  }
  cat.look += (clamp(to, -0.95, 0.95) - cat.look) * Math.min(1, dt * 7);
}

/* --- One moment of each thing it does -------------------------------------- */

function sit(life: Life, dt: number) {
  const { cat, butterfly } = life;
  const near = awayFromButterfly(life);
  const swingsBefore = Math.floor(cat.tail);
  const keen = cat.looksAt === "butterfly" && near < 1.6 ? 2.1 : 1;
  cat.tail += (dt / 6) * (cat.leaving ? 3.6 : keen);
  notice(life, dt);

  if (cat.act) {
    cat.acted += dt;
    if (cat.acted > (cat.act === "bat" ? LASTS.bat : cat.actLasts)) {
      cat.act = "";
      cat.nextAct = between(5, 12);
    }
    return;
  }
  if (cat.leaving) {
    // It gets up with its tail and its head where the next drawing has them.
    if (Math.floor(cat.tail) > swingsBefore && Math.abs(cat.look) < 0.16) {
      cat.tail = 0;
      cat.leaving = false;
      enter(cat, "rise");
    }
    return;
  }
  const side = sideOf(cat);
  const inReach = near < 0.72 && butterfly.y < 1.15 && !butterfly.rests && side < 4;
  if (
    inReach &&
    Math.abs(straight(toward(cat, butterfly) - cat.angle)) < 0.8 &&
    Math.random() < dt * 2.4
  ) {
    Object.assign(cat, { act: "bat", acted: 0 });
  } else if ((cat.nextAct -= dt) < 0 && side < 4) {
    cat.act = side < 2 && Math.random() < 0.6 ? "ear" : "lick";
    cat.acted = 0;
    cat.actLasts = cat.act === "ear" ? between(1.5, 2.6) : between(2.6, 4.4);
  } else if ((cat.wait -= dt) < 0 || (near < 1.5 && cat.since > 3 && Math.random() < dt * 0.22)) {
    cat.leaving = true;
  }
}

function go(life: Life, dt: number) {
  const { cat, butterfly } = life;
  const last = cat.path.length < 2;
  const away = walk(cat, cat.path[0], cat.top, last ? 0 : -0.4, dt);
  if (away < (last ? 0.06 : 0.2)) {
    if (!last) cat.path.shift();
    else if (cat.then === "sniff" || cat.then === "pause") enter(cat, cat.then);
    else rest(life, cat.then);
  } else if (cat.since > 14) {
    rest(life, "sit");
  } else if (
    cat.then !== "sniff" && awayFromButterfly(life) < 0.9 &&
    !butterfly.rests && Math.random() < dt * 0.8
  ) {
    hunt(cat);
  }
}

function pounce({ cat, butterfly }: Life, dt: number) {
  const leap = cat.since / LASTS.pounce;
  if (leap > 0.25 && leap < 0.75) moveOn(cat, 1.15, dt);
  if (leap > 0.32 && !cat.leapt) {
    // It never catches it. The butterfly is up and away in time.
    cat.leapt = true;
    cat.hunts--;
    butterfly.speed.y = 2.5;
    Object.assign(butterfly, {
      rests: false, goal: "air", wait: between(2, 3.2),
      to: { ...findSpot(cat, 0.9, 2), y: cat.hunts > 0 ? 0.62 : 1.7 },
    });
  }
  if (leap < 1) return;
  if (cat.hunts > 0) return enter(cat, "chase");
  cat.busy = between(0.7, 1.5);
  enter(cat, "watch");
}

function loaf(life: Life, dt: number) {
  const { cat, butterfly } = life;
  const carries = butterfly.goal === "cat" && butterfly.rests;
  const side = sideOf(cat);
  notice(life, dt);
  if (
    !cat.rolled && !cat.poked && !carries && cat.since > 1.3 &&
    (side === 1 || side === 2) && Math.random() < dt * 1.1
  ) {
    cat.rolled = true;
    if (Math.random() < 0.9) return rollOver(cat, Math.random() < 0.64 ? "belly" : "side");
  }
  if ((cat.wait -= dt) < 0 && !carries) enter(cat, "getup");
}

function rollOver(cat: Cat, to: Cat["rollTo"]) {
  if (cat.state === "loaf") cat.rollFrom = 0;
  cat.rollTo = to;
  enter(cat, "roll");
}

function roll(cat: Cat) {
  const to = ROLLED[cat.rollTo];
  if (cat.since <= LASTS.rollStep * Math.abs(to - cat.rollFrom) + 0.05) return;
  cat.rollFrom = to;
  cat.paws = 0;
  cat.wait =
    cat.rollTo === "belly" ? between(4, 8)
    : cat.rollTo === "side" ? between(6, 11)
    : cat.poked ? 0
    : between(1, 3);
  enter(cat, cat.rollTo);
}

/** On its back or its side until it has had enough, unless something sits on it. */
function rollBack({ cat, butterfly }: Life, dt: number, other: Cat["rollTo"], chance: number) {
  if ((cat.wait -= dt) > 0) return;
  if (butterfly.goal === "cat" && butterfly.rests && !cat.poked) return;
  rollOver(cat, Math.random() < chance && !cat.poked ? other : "loaf");
}

export function stepCat(life: Life, dt: number) {
  const { cat, butterfly, garden } = life;
  if (!life.awake) return;
  cat.since += dt;
  switch (cat.state) {
    case "sit":
      return sit(life, dt);
    case "rise":
      if (cat.since < LASTS.rise) return;
      if (Math.random() < 0.34 && !cat.poked) return enter(cat, "stretch");
      return decide(life);
    case "stretch":
      if (cat.since > LASTS.stretch) decide(life);
      return;
    case "go":
      return go(life, dt);
    case "sniff":
      turn(cat, nearestSide(toward(cat, FLOWERS[cat.flower])), 4, dt);
      if (cat.since > 0.5) garden.touched[cat.flower] = 0.35;
      if (cat.since < LASTS.sniff) return;
      return Math.random() < 0.5 ? rest(life, "sit") : enter(cat, "pause");
    case "pause":
      if (cat.since < cat.busy) return;
      cat.busy = between(0.5, 1.3);
      if (Math.random() < 0.45) return rest(life, Math.random() < 0.7 ? "sit" : "loaf");
      return decide(life);
    case "chase": {
      if (!butterfly.here || (butterfly.goal === "away" && cat.since > 0.4) || cat.since > 7) {
        cat.hunts = 0;
        return enter(cat, "pause");
      }
      const away = walk(cat, butterfly, 1.32, 0.42, dt);
      if (cat.since > 0.45 && away < 0.66 && butterfly.y < 1.3) enter(cat, "crouch");
      return;
    }
    case "crouch":
      turn(cat, nearestSide(toward(cat, butterfly)), cat.since < 0.3 ? 7 : 0, dt);
      if (cat.since < LASTS.crouch) return;
      cat.angle = straight(nearestSide(cat.angle));
      cat.leapt = false;
      return enter(cat, "pounce");
    case "pounce":
      return pounce(life, dt);
    case "watch":
      if (cat.since < cat.busy) return;
      if (Math.random() < 0.6) return rest(life, Math.random() < 0.75 ? "sit" : "loaf");
      return wander(cat);
    case "turn":
      if (turn(cat, cat.facing, 3.4, dt) > 0.02 || cat.since < 0.25) return;
      cat.angle = straight(cat.facing);
      return enter(cat, cat.pose === "sit" ? "down" : "lie");
    case "down":
      if (cat.since < LASTS.down) return;
      Object.assign(cat, { tail: 0, look: 0, act: "", leaving: false });
      cat.wait = between(6, 14);
      cat.nextAct = between(1.6, 7);
      return enter(cat, "sit");
    case "lie":
      if (cat.since < LASTS.lie) return;
      Object.assign(cat, { look: 0, leaving: false, rolled: false });
      cat.wait = between(8, 14);
      return enter(cat, "loaf");
    case "loaf":
      return loaf(life, dt);
    case "roll":
      return roll(cat);
    case "belly": {
      const plays = awayFromButterfly(life) < 1.3 && !butterfly.rests;
      cat.eyesOpen = plays || cat.since % 5 < 1.4;
      cat.tickled *= Math.exp(-dt * 0.9);
      cat.paws +=
        dt *
        (cat.tickled > 0.15 ? 2.1
        : plays ? 1.25
        : 0.35 + 0.85 * smooth(clamp(Math.sin(cat.since * 1.5) * 2)));
      return rollBack(life, dt, "side", 0.45);
    }
    case "side":
      return rollBack(life, dt, "belly", 0.3);
    case "getup":
      if (cat.since < LASTS.getup) return;
      return Math.random() < 0.6 ? void enter(cat, "stretch") : decide(life);
  }
}

/** Someone touched it. Lying down it rolls over, and otherwise it gets up. */
export function poke({ cat, butterfly }: Life) {
  const side = sideOf(cat);
  if (cat.state === "belly") {
    cat.wait = Math.max(cat.wait, 2.5);
    cat.tickled = 1;
  } else if (cat.state === "side" || (cat.state === "loaf" && (side === 1 || side === 2))) {
    cat.rolled = true;
    rollOver(cat, "belly");
  } else if (cat.state !== "roll") {
    Object.assign(cat, { wait: 0, act: "", poked: true });
    if (!butterfly.here) butterfly.wait = 0;
  }
}

export function flickEar(cat: Cat) {
  if (cat.state === "sit" && !cat.act && !cat.leaving && sideOf(cat) < 2)
    Object.assign(cat, { act: "ear", acted: 0, actLasts: 0.7 });
}
