import type { Light } from "../sky";
import { createPencil, newSheet, type Pencil, steady, TURN } from "./pencil";

/** A shadow needs no detail, so it is drawn small. */
const RATIO = 0.6;
/** The outline sheet, and where 0, 0 of the drawing is on it. */
const OUTLINE = { width: 540, height: 362, x: 150, y: 178 };
/** The ground the shadow falls on, and where the feet of the friends are on it. */
const GROUND = { width: 1100, height: 100, x: 400, y: 10 };
const FEET = 173;
const COPIES = 11;

/**
 * The outline of everything, laid flat on the ground several times over, so
 * that its edge gets softer further out.
 */
export function createShadow() {
  const outline = newSheet(OUTLINE.width, OUTLINE.height, RATIO);
  const flat = newSheet(GROUND.width, GROUND.height, RATIO);

  return {
    update(light: Light, night: boolean, draw: (pencil: Pencil) => void) {
      const { ctx: shape } = outline;
      shape.clearRect(0, 0, OUTLINE.width, OUTLINE.height);
      shape.save();
      shape.translate(OUTLINE.x, OUTLINE.y);
      draw(createPencil(shape, { night, light: null, plain: true }));
      shape.restore();

      const { ctx } = flat;
      const { shadow } = light;
      ctx.setTransform(RATIO, 0, 0, RATIO, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, GROUND.width, GROUND.height);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 1 / COPIES;
      for (let i = 0; i < COPIES; i++) {
        const across = (i / (COPIES - 1)) * 2 - 1;
        const down = (((i * 7) % COPIES) / (COPIES - 1)) * 2 - 1;
        const x = shadow.x * (1 + across * 0.2) + across * 0.025;
        const y = shadow.y * (1 + down * 0.22);
        ctx.setTransform(
          RATIO, 0, -x * RATIO, -y * RATIO,
          (GROUND.x + FEET * x) * RATIO, (GROUND.y + FEET * y) * RATIO,
        );
        ctx.drawImage(outline.canvas, -OUTLINE.x, -OUTLINE.y, OUTLINE.width, OUTLINE.height);
      }
      ctx.setTransform(RATIO, 0, 0, RATIO, 0, 0);
    },
    /** Lets spots of sun through the leaves, which move a little. */
    dapple({ shadow }: Light, leaves: number, time: number, still: boolean) {
      const { ctx } = flat;
      ctx.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 26; i++) {
        const above = 150 + steady(i * 3.3) * 150;
        const sway = still ? 0 : Math.sin(time * 0.5 + i * 0.4) * 2.5;
        const x = -14 + (steady(i * 7.1) - 0.5) * 150 + sway;
        const size = 3 + steady(i * 1.9) * 6;
        ctx.globalAlpha = 0.3 * leaves * (still ? 0.7 : 0.7 + 0.3 * Math.sin(time * 0.9 + i));
        ctx.beginPath();
        ctx.ellipse(
          GROUND.x + x + above * shadow.x, GROUND.y + above * shadow.y,
          size * 1.5, size * 0.55, 0, 0, TURN,
        );
        ctx.fill();
      }
    },
    /** Gives it its colour. It fades out the further it falls. */
    finish({ shadow }: Light) {
      const { ctx } = flat;
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-in";
      const fade = ctx.createLinearGradient(0, 8, 0, 72);
      fade.addColorStop(0, shadow.color);
      fade.addColorStop(0.35, `${shadow.color}b0`);
      fade.addColorStop(1, `${shadow.color}00`);
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, GROUND.width, GROUND.height);
    },
    /** Lays it on `ctx`, which has to be in the units of the friends. */
    lay(ctx: CanvasRenderingContext2D, alpha: number) {
      const before = ctx.globalAlpha;
      ctx.globalAlpha = alpha;
      ctx.drawImage(flat.canvas, -GROUND.x, FEET - GROUND.y, GROUND.width, GROUND.height);
      ctx.globalAlpha = before;
    },
  };
}
