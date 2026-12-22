import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionary";
import { startDissolve } from "../effects/dissolve";
import { starPlace } from "../effects/star-place";
import { useUnsent } from "../model/unsent.store";
import { FadingSheet } from "./fading-sheet";

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function ReleaseScreen({ dict }: { dict: Dictionary }) {
  const trace = useUnsent((state) => state.trace);
  const { finishRelease, closingIndex } = useUnsent.getState();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fadeOnly, setFadeOnly] = useState(prefersReducedMotion);

  useEffect(() => {
    if (fadeOnly || !trace || !canvas.current) return;
    try {
      const star = starPlace(closingIndex);
      return startDissolve(canvas.current, trace, star, finishRelease);
    } catch {
      // The letter is already gone from state, so only the visual changes.
      const fallback = requestAnimationFrame(() => setFadeOnly(true));
      return () => cancelAnimationFrame(fallback);
    }
  }, [fadeOnly, trace, closingIndex, finishRelease]);

  return (
    <>
      <p
        data-arrive
        tabIndex={-1}
        role="status"
        className="sr-only"
      >
        {dict.releasing.status}
      </p>
      {fadeOnly && trace ? (
        <FadingSheet trace={trace} onDone={finishRelease} />
      ) : (
        <canvas ref={canvas} aria-hidden="true" className="release-canvas" />
      )}
      <button
        type="button"
        className="button-quiet skip"
        onClick={finishRelease}
      >
        {dict.releasing.skip}
      </button>
    </>
  );
}
