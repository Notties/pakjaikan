import { clamp } from "./math";

const POOL = 8;
const WIDTH = 100;
const HEIGHT = 60;

/**
 * Small puffs of fog that lift off new letters, so words seem to surface. A
 * puff never holds a copy of what it covers. The same few elements are used
 * again and again, which keeps typing light.
 */
export function createPuffs(host: HTMLElement) {
  const pool = Array.from({ length: POOL }, () => {
    const puff = document.createElement("div");
    puff.className = "puff";
    host.append(puff);
    // Drawn once, too faint to see, so the first key does not wait for it.
    puff.animate([{ opacity: 0.01 }, { opacity: 0.01 }], 400);
    return puff;
  });
  let turn = 0;
  let before = 0;

  return {
    lift(box: DOMRect) {
      // Fast typing clears faster, so the words never fall behind.
      const now = performance.now();
      const duration = clamp((now - before) * 4, 300, 720);
      before = now;

      const x = box.left + box.width / 2 - WIDTH / 2;
      const y = box.top + box.height / 2 - HEIGHT / 2;
      const wide = (box.width + 34) / WIDTH;
      const tall = (box.height * 1.15) / HEIGHT;
      pool[turn++ % POOL].animate(
        [
          {
            opacity: 1,
            transform: `translate(${x}px, ${y}px) scale(${wide}, ${tall})`,
          },
          {
            opacity: 0,
            transform: `translate(${x}px, ${y - 10}px) scale(${wide * 1.35}, ${tall * 1.6})`,
          },
        ],
        { duration, easing: "cubic-bezier(0.3, 0.3, 0.4, 1)" },
      );
    },
    remove() {
      for (const puff of pool) puff.remove();
    },
  };
}
