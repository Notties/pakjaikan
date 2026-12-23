import { drawLamplight } from "./scene/night";

/**
 * Gets ready, while nothing is happening, for what may come later: the
 * handwriting of the other language, and the lamp for when it gets dark.
 */
export function warmUp() {
  const work = () => {
    // A font that does not come is replaced by the next one in the list.
    document.fonts.forEach((font) => void font.load().catch(() => {}));
    try {
      drawLamplight();
    } catch {
      // The page works the same without drawings.
    }
  };
  if (!("requestIdleCallback" in window)) {
    const timer = setTimeout(work, 600);
    return () => clearTimeout(timer);
  }
  const request = requestIdleCallback(work, { timeout: 3000 });
  return () => cancelIdleCallback(request);
}
