import { drawLamplight } from "./scene/night";
import { readySound } from "./sound/sound";

/**
 * Gets ready, while nothing is happening, for what may come later: the
 * handwriting of the other language, the lamp for when it gets dark, and the
 * sound that starts with the first touch.
 */
export function warmUp() {
  const work = () => {
    // A font that does not come is replaced by the next one in the list.
    document.fonts.forEach((font) => void font.load().catch(() => {}));
    try {
      drawLamplight();
      readySound();
    } catch {
      // The page works the same without drawings or sound.
    }
  };
  if (!("requestIdleCallback" in window)) {
    const timer = setTimeout(work, 600);
    return () => clearTimeout(timer);
  }
  const request = requestIdleCallback(work, { timeout: 3000 });
  return () => cancelIdleCallback(request);
}
