import { between, clamp, mix } from "./math";

/** Two pencils, one from each side. They cross in the middle. */
const PENCILS = {
  day: ["#9fcaa6", "#a3c9da"],
  night: ["#437470", "#486a97"],
} as const;
/** Pixels between two strokes, and how thick one is. */
const APART = 2.5;
const THICK = [1.1, 2.1] as const;
/** The way the hand goes, up to the right, in radians. */
const SLANT = -0.72;
/** Points along each side of the piece of paper that is used over and over. */
const TILE = 128;

let paper: HTMLCanvasElement | null = null;

/** Rough paper. The pencil only catches where it is high. */
function roughPaper() {
  if (paper) return paper;
  paper = document.createElement("canvas");
  paper.width = paper.height = TILE;
  const ctx = paper.getContext("2d");
  if (!ctx) return paper;
  const image = ctx.createImageData(TILE, TILE);
  for (let i = 3; i < image.data.length; i += 4)
    image.data[i] = 255 * clamp(between(0.18, 1.5));
  ctx.putImageData(image, 0, 0);
  return paper;
}

/** Shades the whole canvas with coloured pencils, stroke by stroke. */
export function shadeWithPencil(canvas: HTMLCanvasElement, night: boolean) {
  const { offsetWidth: width, offsetHeight: height } = canvas;
  const ctx = canvas.getContext("2d");
  if (!ctx || !width || !height) return;
  const fine = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * fine);
  canvas.height = Math.round(height * fine);
  ctx.setTransform(fine, 0, 0, fine, width * fine * 0.5, height * fine * 0.5);
  ctx.lineCap = "round";

  const wide = width / 2 - 5;
  const tall = height / 2 - 5;
  const inside = (x: number, y: number) =>
    Math.abs(x / wide) ** 3.4 + Math.abs(y / tall) ** 3.4 < 1;

  PENCILS[night ? "night" : "day"].forEach((color, side) => {
    const slant = SLANT + (side ? 0.13 : -0.05);
    const along = [Math.cos(slant), Math.sin(slant)];
    const reach = Math.hypot(wide, tall);
    ctx.strokeStyle = color;
    for (let across = -reach; across < reach; across += APART * between(0.7, 1.3)) {
      // Where this stroke comes into the shape, and where it goes out again.
      let from = Infinity;
      let to = -Infinity;
      // Each pencil covers a little more than its half, and never ends in a line.
      const past = wide * between(-0.02, 0.6);
      for (let at = -reach; at <= reach; at += 3) {
        const x = at * along[0] - across * along[1];
        const y = at * along[1] + across * along[0];
        if (!inside(x, y) || (side ? x < -past : x > past)) continue;
        from = Math.min(from, at);
        to = Math.max(to, at);
      }
      if (to - from < 6) continue;
      // No hand stops at the same place twice.
      from += between(-3, 7);
      to -= between(-3, 7);
      const point = (at: number, off: number) =>
        [at * along[0] - (across + off) * along[1], at * along[1] + (across + off) * along[0]] as const;
      ctx.globalAlpha = between(0.5, 0.95);
      ctx.lineWidth = between(...THICK);
      ctx.beginPath();
      ctx.moveTo(...point(from, 0));
      ctx.quadraticCurveTo(...point(mix(from, to, 0.5), between(-2.5, 2.5)), ...point(to, between(-1.2, 1.2)));
      ctx.stroke();
    }
  });

  const rough = ctx.createPattern(roughPaper(), "repeat");
  if (!rough) return;
  ctx.setTransform(fine * 0.8, 0, 0, fine * 0.8, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = rough;
  ctx.fillRect(0, 0, width * 1.3, height * 1.3);
}
