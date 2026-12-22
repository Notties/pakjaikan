import type { LetterTrace, Rect } from "../model/unsent.store";

const INK = "#26303A";
const EMBER = "#C9731F";
const GOLD = "#FFD79A";
const FLECKS = ["#FBF5E8", "#EBDCC0", "#D9C39F"];
/** The sheet from top to bottom. Keep in step with `--paper` in globals.css. */
const PAPER = ["#FCF7EB", "#F4E7CF"];
const FOLDS = [1 / 3, 2 / 3];

const MAX_CELLS = 3200;
const MIN_CELL_SIZE = 9;
const MAX_PARTICLES = 5000;
const MAX_SPARKS = 170;
const MAX_PIXEL_RATIO = 2;
/** How far the sheet's shadow reaches, so that it crumbles too. */
const SHADOW_REACH = 60;

/**
 * Seconds. The ink warms, the page crumbles upwards, and while the dust clears
 * a few sparks find their way to one point and become a star.
 */
const HOLD = 0.6;
const SWEEP = 1.7;
const RAGGEDNESS = 0.3;
const LONGEST_LIFE = 1.5;
const WARM_UP = 0.8;
const STAR_AT = 3.9;
const DURATION = 4.7;

interface Cell {
  x: number;
  y: number;
  at: number;
}

/** Dust that does not fade out, but gathers where the star will be. */
interface Spark {
  x: number;
  y: number;
  born: number;
  arrives: number;
  bend: number;
  size: number;
}

interface Particle {
  x: number;
  y: number;
  born: number;
  life: number;
  driftX: number;
  driftY: number;
  sway: number;
  phase: number;
  size: number;
  color: string;
}

const between = (min: number, max: number) =>
  min + Math.random() * (max - min);

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function visiblePart(rect: Rect, width: number, height: number): Rect {
  const x = clamp(rect.x, 0, width);
  const y = clamp(rect.y, 0, height);
  return {
    x,
    y,
    width: Math.max(0, clamp(rect.x + rect.width, 0, width) - x),
    height: Math.max(0, clamp(rect.y + rect.height, 0, height) - y),
  };
}

/** Handwriting that says nothing: it only shares its length with the letter. */
function inkPath(line: Rect) {
  const middle = line.y + line.height * 0.55;
  const reach = Math.min(line.height * 0.14, 6);
  const end = line.x + line.width;
  let x = line.x;

  const path = new Path2D();
  while (x < end) {
    const wordEnd = Math.min(end, x + between(16, 58));
    path.moveTo(x, middle + reach);
    while (x < wordEnd) {
      const next = x + between(5, 11);
      const top = middle - reach * (Math.random() < 0.18 ? 2.4 : between(0.4, 1));
      const bottom = middle + reach * (Math.random() < 0.1 ? 2 : between(0.8, 1.1));
      const lean = between(1, 4);
      path.bezierCurveTo(x + lean, top, next + lean, top, next, middle);
      path.quadraticCurveTo(next - lean, bottom, next + 1, middle + reach);
      x = next + 1;
    }
    x = wordEnd + between(6, 10);
  }
  return path;
}

function paperFill(ctx: CanvasRenderingContext2D, sheet: Rect) {
  const paper = ctx.createLinearGradient(0, sheet.y, 0, sheet.y + sheet.height);
  paper.addColorStop(0, PAPER[0]);
  paper.addColorStop(1, PAPER[1]);
  return paper;
}

function foldFill(ctx: CanvasRenderingContext2D, sheet: Rect) {
  const folds = ctx.createLinearGradient(0, sheet.y, 0, sheet.y + sheet.height);
  for (const fold of FOLDS) {
    folds.addColorStop(fold - 0.022, "rgba(122, 92, 52, 0)");
    folds.addColorStop(fold, "rgba(122, 92, 52, 0.13)");
    folds.addColorStop(fold, "rgba(255, 255, 255, 0.5)");
    folds.addColorStop(fold + 0.022, "rgba(255, 255, 255, 0)");
  }
  return folds;
}

function paintLetter(
  layer: HTMLCanvasElement,
  { sheet, lines }: LetterTrace,
  ratio: number,
  viewportHeight: number,
) {
  const ctx = layer.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  ctx.scale(ratio, ratio);

  ctx.save();
  ctx.shadowColor = "rgba(6, 14, 24, 0.42)";
  ctx.shadowBlur = 44 * ratio;
  ctx.shadowOffsetY = 14 * ratio;
  ctx.fillStyle = paperFill(ctx, sheet);
  ctx.fillRect(sheet.x, sheet.y, sheet.width, sheet.height);
  ctx.restore();
  ctx.fillStyle = foldFill(ctx, sheet);
  ctx.fillRect(sheet.x, sheet.y, sheet.width, sheet.height);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const ink = lines
    .filter((line) => line.y + line.height > 0 && line.y < viewportHeight)
    .map((line) => {
      const path = inkPath(line);
      ctx.stroke(path);
      return { path, y: line.y + line.height / 2 };
    });
  return { ctx, ink };
}

/** The last line goes first, so the opening words are the last to leave. */
const leavesAt = (area: Rect, y: number) =>
  HOLD + clamp(1 - (y - area.y) / area.height, 0, 1) * SWEEP;

function plan(area: Rect, lines: Rect[]) {
  const step = Math.max(
    MIN_CELL_SIZE,
    Math.sqrt((area.width * area.height) / MAX_CELLS),
  );
  const cells: Cell[] = [];
  const particles: Particle[] = [];
  const sparks: Spark[] = [];
  const a = between(0, 6);
  const b = between(0, 6);

  const right = area.x + area.width;
  const bottom = area.y + area.height;

  for (let y = area.y - SHADOW_REACH; y < bottom + SHADOW_REACH; y += step) {
    const leaves = leavesAt(area, y);
    const row = lines.filter(
      (line) => y + step > line.y + line.height * 0.3 && y < line.y + line.height * 0.75,
    );

    for (let x = area.x - SHADOW_REACH; x < right + SHADOW_REACH; x += step) {
      const wave =
        (Math.sin(x * 0.017 + a) + Math.sin(x * 0.041 + y * 0.02 + b)) / 4 + 0.5;
      const at =
        leaves + (wave * 0.7 + Math.random() * 0.3) * RAGGEDNESS;
      cells.push({ x: x + step / 2, y: y + step / 2, at });

      const onSheet = x >= area.x && x < right && y >= area.y && y < bottom;
      if (!onSheet) continue;

      const inked = row.some(
        (line) => x + step > line.x && x < line.x + line.width,
      );
      const count = inked ? 5 : Math.random() < 0.6 ? 1 : 0;
      for (let i = 0; i < count && particles.length < MAX_PARTICLES; i++) {
        const isInk = inked && i < 4;
        particles.push({
          x: x + between(0, step),
          y: y + between(0, step),
          born: at + between(-0.05, 0.1),
          life: between(0.7, LONGEST_LIFE - 0.1),
          driftX: between(-26, 34),
          driftY: between(-120, -30),
          sway: between(4, 18),
          phase: between(0, Math.PI * 2),
          size: isInk ? between(0.9, 2) : between(1.4, 3.2),
          color: isInk ? GOLD : FLECKS[Math.floor(Math.random() * FLECKS.length)],
        });
      }
    }
  }

  // Every spark starts from somewhere on the sheet, as its part lets go.
  for (let i = 0; i < MAX_SPARKS; i++) {
    const y = between(area.y, bottom);
    sparks.push({
      x: between(area.x, right),
      y,
      born: leavesAt(area, y) + between(0, 0.3),
      arrives: STAR_AT - Math.random() ** 1.6 * 1.1,
      bend: between(-90, 90),
      size: between(5, 12),
    });
  }

  cells.sort((one, other) => one.at - other.at);
  // Grouping by colour avoids changing the canvas fill for every particle.
  particles.sort((one, other) => (one.color < other.color ? -1 : 1));
  return { cells, particles, sparks, brush: step * 1.7 };
}

function softBrush(radius: number, ratio: number) {
  const brush = document.createElement("canvas");
  const size = Math.ceil(radius * 2 * ratio);
  brush.width = size;
  brush.height = size;
  const ctx = brush.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  const gradient = ctx.createRadialGradient(
    size / 2, size / 2, 0,
    size / 2, size / 2, size / 2,
  );
  gradient.addColorStop(0, "#000");
  gradient.addColorStop(0.78, "#000");
  gradient.addColorStop(1, "transparent");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return brush;
}

function glowSprite() {
  const glow = document.createElement("canvas");
  glow.width = glow.height = 64;
  const ctx = glow.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  const light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, "rgba(255, 250, 236, 1)");
  light.addColorStop(0.14, "rgba(255, 226, 172, 0.85)");
  light.addColorStop(0.4, "rgba(255, 200, 124, 0.2)");
  light.addColorStop(1, "rgba(255, 190, 110, 0)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 64, 64);
  return glow;
}

/**
 * Plays the letter's shape crumbling into light on a canvas that covers the
 * viewport. `star` is a point in fractions of the viewport. Throws if canvas cannot be used. Returns a cancel function.
 */
export function startDissolve(
  canvas: HTMLCanvasElement,
  trace: LetterTrace,
  star: { x: number; y: number },
  onDone: () => void,
): () => void {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");

  const width = document.documentElement.clientWidth;
  const height = window.innerHeight;
  const ratio = clamp(window.devicePixelRatio || 1, 1, MAX_PIXEL_RATIO);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const layer = document.createElement("canvas");
  layer.width = canvas.width;
  layer.height = canvas.height;
  const { ctx: layerContext, ink } = paintLetter(layer, trace, ratio, height);

  const area = visiblePart(trace.sheet, width, height);
  const { cells, particles, sparks, brush: radius } = plan(area, trace.lines);
  const brush = softBrush(radius, ratio);
  const glow = glowSprite();
  const target = { x: star.x * width, y: star.y * height };
  layerContext.strokeStyle = EMBER;
  layerContext.lineWidth = 1.8;

  let frame = 0;
  let nextCell = 0;
  let startedAt: number | null = null;

  const draw = (now: number) => {
    startedAt ??= now;
    const time = (now - startedAt) / 1000;

    // Each line warms from ink to ember shortly before it goes.
    layerContext.globalCompositeOperation = "source-atop";
    layerContext.globalAlpha = 0.14;
    for (const { path, y } of ink) {
      const until = leavesAt(area, y) + RAGGEDNESS - time;
      if (until > 0 && until < WARM_UP) layerContext.stroke(path);
    }

    layerContext.globalCompositeOperation = "destination-out";
    layerContext.globalAlpha = 1;
    while (nextCell < cells.length && cells[nextCell].at <= time) {
      const cell = cells[nextCell++];
      layerContext.drawImage(
        brush,
        cell.x - radius, cell.y - radius,
        radius * 2, radius * 2,
      );
    }

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);

    // The brush has soft edges, so clear the last faint traces at the end.
    const leftover = 1 - clamp((time - HOLD - SWEEP) / RAGGEDNESS, 0, 1);
    if (leftover > 0) {
      context.globalAlpha = leftover;
      context.drawImage(layer, 0, 0);
    }

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    let color = "";
    for (const particle of particles) {
      const age = time - particle.born;
      if (age < 0 || age > particle.life) continue;
      const progress = age / particle.life;
      if (color !== particle.color) {
        color = particle.color;
        context.fillStyle = color;
      }
      context.globalAlpha = (1 - progress) ** 1.4;
      const size = particle.size * (1 - progress * 0.5);
      context.fillRect(
        particle.x +
          particle.driftX * age * (0.4 + progress) +
          Math.sin(particle.phase + age * 2.4) * particle.sway * progress,
        particle.y + particle.driftY * age * (0.35 + progress),
        size, size,
      );
    }

    context.globalCompositeOperation = "lighter";
    const shine = (x: number, y: number, size: number, alpha: number) => {
      context.globalAlpha = clamp(alpha, 0, 1);
      context.drawImage(glow, x - size, y - size, size * 2, size * 2);
    };
    for (const spark of sparks) {
      const way = (time - spark.born) / (spark.arrives - spark.born);
      if (way <= 0 || way >= 1) continue;
      const eased = way * way * (3 - 2 * way);
      const aside = Math.sin(way * Math.PI) * spark.bend;
      shine(
        spark.x + (target.x - spark.x) * eased + aside,
        spark.y + (target.y - spark.y) * eased + aside * 0.3,
        spark.size * (1 - way * 0.45),
        Math.min(1, way * 6) * 0.9,
      );
    }
    // The star brightens as sparks arrive, flares once, and settles.
    const gathered = clamp((time - HOLD - SWEEP) / (STAR_AT - HOLD - SWEEP), 0, 1);
    if (gathered > 0) {
      const settle = clamp((time - STAR_AT) / (DURATION - STAR_AT), 0, 1);
      const flare = Math.sin(settle * Math.PI);
      shine(target.x, target.y, 6 + 14 * gathered ** 2 + 46 * flare, gathered);
    }
    context.globalCompositeOperation = "source-over";
    context.globalAlpha = 1;

    if (time < DURATION) frame = requestAnimationFrame(draw);
    else onDone();
  };

  frame = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(frame);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
  };
}
