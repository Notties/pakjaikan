import { flushSync } from "react-dom";

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Lets the sheet of paper glide to its next place instead of cutting to it.
 * Browsers without view transitions simply change screens.
 */
export function moveSheet(update: () => void) {
  if (!document.startViewTransition || prefersReducedMotion()) {
    update();
    return;
  }
  document.startViewTransition(() => flushSync(update));
}
