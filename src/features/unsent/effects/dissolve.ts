import type { LetterTrace, Rect } from "../model/unsent.store";

const INK = "#302D28";
const SHEET = "#FAF8F3";
const FLECKS = ["#CFC4B0", "#DDD4C4", "#B9AF9E"];

const MAX_CELLS = 3200;
const MIN_CELL_SIZE = 9;
const MAX_PARTICLES = 6000;
const MAX_PIXEL_RATIO = 2;
/** How far the sheet's shadow reaches, so that it crumbles too. */
const SHADOW_REACH = 44;

/** Seconds. The page holds still, crumbles upwards, and the dust clears. */
const HOLD = 0.4;
const SWEEP = 1.5;
const RAGGEDNESS = 0.3;
const LONGEST_LIFE = 1.4;
const DURATION = HOLD + SWEEP + RAGGEDNESS + LONGEST_LIFE;

interface Cell {
  x: number;
  y: number;
  at: number;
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
function drawInk(ctx: CanvasRenderingContext2D, line: Rect) {
  const middle = line.y + line.height * 0.55;
  const reach = Math.min(line.height * 0.14, 6);
  const end = line.x + line.width;
  let x = line.x;

  ctx.beginPath();
  while (x < end) {
    const wordEnd = Math.min(end, x + between(16, 58));
    ctx.moveTo(x, middle + reach);
    while (x < wordEnd) {
      const next = x + between(5, 11);
      const top = middle - reach * (Math.random() < 0.18 ? 2.4 : between(0.4, 1));
      const bottom = middle + reach * (Math.random() < 0.1 ? 2 : between(0.8, 1.1));
      const lean = between(1, 4);
      ctx.bezierCurveTo(x + lean, top, next + lean, top, next, middle);
      ctx.quadraticCurveTo(next - lean, bottom, next + 1, middle + reach);
      x = next + 1;
    }
    x = wordEnd + between(6, 10);
  }
  ctx.stroke();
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
  ctx.shadowColor = "rgba(70, 58, 38, 0.16)";
  ctx.shadowBlur = 28 * ratio;
  ctx.shadowOffsetY = 10 * ratio;
  ctx.fillStyle = SHEET;
  ctx.fillRect(sheet.x, sheet.y, sheet.width, sheet.height);
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const line of lines) {
    if (line.y + line.height > 0 && line.y < viewportHeight) drawInk(ctx, line);
  }
  return ctx;
}

function plan(area: Rect, lines: Rect[]) {
  const step = Math.max(
    MIN_CELL_SIZE,
    Math.sqrt((area.width * area.height) / MAX_CELLS),
  );
  const cells: Cell[] = [];
  const particles: Particle[] = [];
  const a = between(0, 6);
  const b = between(0, 6);

  const right = area.x + area.width;
  const bottom = area.y + area.height;

  for (let y = area.y - SHADOW_REACH; y < bottom + SHADOW_REACH; y += step) {
    // The last line goes first, so the name at the top is the last to leave.
    const order = clamp(1 - (y - area.y) / area.height, 0, 1);
    const row = lines.filter(
      (line) => y + step > line.y + line.height * 0.3 && y < line.y + line.height * 0.75,
    );

    for (let x = area.x - SHADOW_REACH; x < right + SHADOW_REACH; x += step) {
      const wave =
        (Math.sin(x * 0.017 + a) + Math.sin(x * 0.041 + y * 0.02 + b)) / 4 + 0.5;
      const at =
        HOLD + order * SWEEP + (wave * 0.7 + Math.random() * 0.3) * RAGGEDNESS;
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
          driftX: between(6, 46),
          driftY: between(-86, -22),
          sway: between(4, 18),
          phase: between(0, Math.PI * 2),
          size: isInk ? between(0.9, 2) : between(1.4, 3.2),
          color: isInk ? INK : FLECKS[Math.floor(Math.random() * FLECKS.length)],
        });
      }
    }
  }

  cells.sort((one, other) => one.at - other.at);
  // Grouping by colour avoids changing the canvas fill for every particle.
  particles.sort((one, other) => (one.color < other.color ? -1 : 1));
  return { cells, particles, brush: step * 1.7 };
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
  gradient.addColorStop(0.55, "#000");
  gradient.addColorStop(1, "transparent");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return brush;
}

/**
 * Plays the letter's shape crumbling into dust on a canvas that covers the
 * viewport. Throws if canvas cannot be used. Returns a cancel function.
 */
export function startDissolve(
  canvas: HTMLCanvasElement,
  trace: LetterTrace,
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
  const layerContext = paintLetter(layer, trace, ratio, height);

  const area = visiblePart(trace.sheet, width, height);
  const { cells, particles, brush: radius } = plan(area, trace.lines);
  const brush = softBrush(radius, ratio);
  layerContext.globalCompositeOperation = "destination-out";

  let frame = 0;
  let nextCell = 0;
  let startedAt: number | null = null;

  const draw = (now: number) => {
    startedAt ??= now;
    const time = (now - startedAt) / 1000;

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
