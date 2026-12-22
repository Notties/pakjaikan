import { mix } from "../math";
import type { Sun } from "../sky";
import { steady } from "./pencil";

/** CSS pixels for each pixel of the glow, which the browser stretches softly. */
const COARSE = 6;
/** A small bright heart and a wide pale edge: how far each reaches, and how strong. */
const LAYERS = [
  { reach: 0.125, strength: 1 },
  { reach: 0.225, strength: 0.36 },
];

/**
 * A breath of warm light in the corner where the sun stands. It is worked out
 * point by point, so there is no edge anywhere, and only when the hour changes.
 * The browser lays it under the page, which costs next to nothing.
 */
export function createSunGlow(host: HTMLElement) {
  const layers = LAYERS.map((layer) => {
    const canvas = document.createElement("canvas");
    host.append(canvas);
    return { ...layer, canvas };
  });

  return {
    draw(sun: Sun, width: number, height: number) {
      const wide = Math.max(1, Math.ceil(width / COARSE));
      const tall = Math.max(1, Math.ceil(height / COARSE));
      const far = Math.min(Math.hypot(width, height), 1050);
      layers.forEach(({ canvas, reach, strength }, layer) => {
        canvas.width = wide;
        canvas.height = tall;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const image = ctx.createImageData(wide, tall);
        const spread = 2 * (reach * far) ** 2;
        for (let y = 0; y < tall; y++)
          for (let x = 0; x < wide; x++) {
            const away =
              (x * COARSE - sun.x * width) ** 2 + (y * COARSE - sun.y * height) ** 2;
            const light = sun.glow * strength * Math.exp(-away / spread) * 255;
            if (light < 0.4) continue;
            const i = y * wide + x;
            image.data.set(sun.color, i * 4);
            // A little noise hides the steps between such pale colours.
            image.data[i * 4 + 3] = light + 5 * (steady(i * 0.37 + layer) - 0.5);
          }
        ctx.putImageData(image, 0, 0);
      });
    },
    /** It swells and fades very slowly, unless `time` stands still. */
    show(amount: number, time: number | null) {
      layers.forEach(({ canvas }, i) => {
        const swell = time === null ? 0.88 : mix(0.76, 1, 0.5 + 0.5 * Math.sin(time * 0.3 + i * 2.6));
        canvas.style.opacity = (amount * swell).toFixed(3);
      });
    },
    remove() {
      for (const { canvas } of layers) canvas.remove();
    },
  };
}
