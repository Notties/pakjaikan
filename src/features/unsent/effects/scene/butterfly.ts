import { between, clamp, smooth, span } from "../math";
import { headOf, isLying } from "./cat";
import { type Life, pick, TURN } from "./life";
import { at, EASY_FLOWERS, findSpot, FLOWERS, insideEdge, type Spot } from "./place";

interface Place extends Spot {
  y: number;
}

/** It goes where it likes: to a flower, over the grass, or onto a sleeping cat. */
export interface Butterfly extends Place {
  here: boolean;
  speed: Place;
  to: Place;
  goal: "air" | "flower" | "cat" | "away";
  rests: boolean;
  wait: number;
  /** Seconds before it leaves the page for a while. */
  left: number;
  beat: number;
  alpha: number;
}

const STILL: Place = { x: 0, y: 0, z: 0 };

export const newButterfly = (): Butterfly => ({
  here: false,
  x: 3.4, y: 1.6, z: 0.2,
  speed: { ...STILL },
  to: { x: 1.4, y: 0.75, z: 1.75 },
  goal: "air",
  rests: false,
  wait: 1.4,
  left: 0,
  beat: 0,
  alpha: 0,
});

export const isAround = ({ here, goal }: Butterfly) => here && goal !== "away";

function chooseGoal({ butterfly, cat }: Life, goal: Butterfly["goal"]) {
  Object.assign(butterfly, { goal, rests: false, wait: between(1.6, 3.4) });
  if (goal === "flower") {
    const flower = pick(FLOWERS.slice(0, EASY_FLOWERS));
    butterfly.to = { x: flower.x - 0.02, y: 0.42, z: flower.z };
  } else if (goal === "cat") {
    butterfly.to = headOf(cat);
  } else if (goal === "away") {
    butterfly.to = pick([{ x: 5.6, y: 3.1, z: 0.4 }, { x: -1.5, y: 6, z: 0.2 }]);
  } else if (cat.state === "belly" && Math.random() < 0.6) {
    butterfly.to = { x: cat.x, y: 0.72, z: cat.z };
  } else {
    butterfly.to = { ...findSpot(butterfly, 0.6, 2.4), y: between(0.55, 1) };
  }
}

export function stepButterfly(life: Life, dt: number) {
  const { butterfly, cat, time } = life;
  if (!butterfly.here) {
    if (!life.awake || (butterfly.wait -= dt) > 0) return;
    Object.assign(butterfly, {
      here: true, x: 3.3, y: 1.7, z: -0.1, speed: { ...STILL }, alpha: 0,
      left: between(28, 46), goal: "air", rests: false, wait: between(1.6, 3.4),
      to: { ...findSpot(cat, 0.45, 1.1), y: 0.8 },
    });
    return;
  }

  butterfly.left -= dt;
  if (butterfly.goal === "cat") {
    if (isLying(cat)) butterfly.to = headOf(cat);
    else chooseGoal(life, "air");
  }
  const { to } = butterfly;
  const far = Math.hypot(to.x - butterfly.x, to.y - butterfly.y, to.z - butterfly.z);
  const lands = butterfly.goal === "flower" || butterfly.goal === "cat";
  if (lands && far < 0.17 && !butterfly.rests) {
    butterfly.rests = true;
    butterfly.wait = between(2.6, 5.5);
  }
  if (
    (butterfly.wait -= dt) < 0 &&
    butterfly.goal !== "away" &&
    (butterfly.rests || butterfly.goal === "air") &&
    !cat.hunts
  )
    chooseGoal(
      life,
      butterfly.left < 0 ? "away"
      : isLying(cat) && cat.since > 2 && Math.random() < 0.5 ? "cat"
      : Math.random() < 0.55 ? "flower"
      : "air",
    );
  if (butterfly.goal === "away" && insideEdge(...at(butterfly.x, butterfly.y, butterfly.z)) <= 0) {
    butterfly.here = false;
    butterfly.wait = between(4, 10);
    return;
  }

  const { rests, goal, speed } = butterfly;
  const pull = rests ? 6 : 2.3;
  const drag = rests ? 4.6 : 2.1;
  const flutter = rests ? 0 : goal === "air" ? 1 : 0.45;
  const wobble: Place = {
    x: 0.16 * Math.sin(time * 2.3) + 0.1 * Math.sin(time * 5.1),
    y: 0.13 * Math.sin(time * 3.4 + 1) + 0.05 * Math.sin(time * 7.7),
    z: 0.15 * Math.sin(time * 2.7 + 2),
  };
  for (const axis of ["x", "y", "z"] as const) {
    const away = butterfly.to[axis] + wobble[axis] * flutter - butterfly[axis];
    speed[axis] += (away * pull - speed[axis] * drag) * dt;
    butterfly[axis] += speed[axis] * dt;
  }
  butterfly.beat += dt * (rests ? 2.2 : 15 + 6 * Math.sin(time * 1.9));
  butterfly.alpha = clamp(butterfly.alpha + dt * 1.5);
}

export function drawButterfly(ctx: CanvasRenderingContext2D, { butterfly, opening }: Life) {
  if (!butterfly.here) return;
  const { x, y, z, rests, beat, speed } = butterfly;
  const [px, py] = at(x, y, z);
  const alpha = insideEdge(px, py) * butterfly.alpha;
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (!rests && y < 1.3 && (opening === null || opening > 5.6)) {
    ctx.fillStyle = "rgb(96 140 128 / 0.16)";
    ctx.beginPath();
    ctx.ellipse(...at(x + y * 0.3, 0, z), 6, 3, 0, 0, TURN);
    ctx.fill();
  }
  ctx.translate(px, py);
  ctx.rotate(clamp((speed.x + speed.z) * 0.2475, -0.5, 0.5));
  // Smaller up close, where it would hide the face of the cat.
  const size = 1.75 * (opening === null ? 1 : 0.55 + 0.45 * smooth(span(opening, 3.4, 5.6)));
  ctx.scale(size, size);
  const wings = rests
    ? 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(beat))
    : 0.25 + 0.75 * Math.abs(Math.sin(beat));
  ctx.lineWidth = 0.9;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = "#6f5b50";
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * wings, 1);
    ctx.fillStyle = "#fbdb82";
    ctx.beginPath();
    ctx.moveTo(0.6, 0);
    ctx.bezierCurveTo(3, -9.5, 11, -10.5, 11, -5.5);
    ctx.bezierCurveTo(11, -1.5, 5, 0.6, 0.6, 0.6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f6b98a";
    ctx.beginPath();
    ctx.moveTo(0.6, 0.4);
    ctx.bezierCurveTo(5, 0.4, 9, 2.6, 7.6, 6);
    ctx.bezierCurveTo(6, 8.8, 2, 5.4, 0.6, 1.4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(0, -2.6);
  ctx.lineTo(0, 3.4);
  ctx.stroke();
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(0, -2.6);
    ctx.quadraticCurveTo(side, -5.5, side * 2.8, -6.6);
  }
  ctx.stroke();
  ctx.restore();
}
