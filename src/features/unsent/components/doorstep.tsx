import { useEffect, useRef } from "react";
import { PencilLine } from "@/components/pencil-line";
import { leaveBehind } from "../effects/leave-behind";
import { useSky } from "../effects/sky";
import { createWaterColour, SPILL } from "../effects/water-colour";

/** Milliseconds the colour takes to spread behind the words. */
const SPREADS = 1300;

/**
 * A line draws itself while the page loads. If the browser wants a touch before
 * there can be sound, the line turns into words on water colour, and rings go
 * out from them, so they look like something to press. A touch anywhere will do.
 */
export function Doorstep({
  text,
  ready,
  onStart,
}: {
  text: string;
  ready: boolean;
  onStart: () => void;
}) {
  const words = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useRef(() => {});

  useEffect(() => {
    start.current = () => {
      if (words.current) leaveBehind(words.current);
      onStart();
    };
  }, [onStart]);

  useEffect(() => {
    if (!ready || !words.current || !canvas.current) return;
    const { offsetWidth: width, offsetHeight: height } = words.current;
    const colour = createWaterColour(canvas.current, { width, height }, false);
    const from = performance.now();
    let request = requestAnimationFrame(function spread(now) {
      const amount = Math.min(1, Math.max(0, now - from) / SPREADS);
      colour?.paint(amount, useSky.getState().night);
      if (amount < 1) request = requestAnimationFrame(spread);
    });
    const forgetSky = useSky.subscribe(({ night }) => colour?.paint(1, night));

    const onKey = ({ key, target }: KeyboardEvent) => {
      // The button answers these by itself.
      if (target instanceof HTMLButtonElement) return;
      if (key === "Enter" || key === " ") start.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(request);
      forgetSky();
      document.removeEventListener("keydown", onKey);
    };
  }, [ready]);

  return (
    <button
      type="button"
      className="doorstep"
      disabled={!ready}
      onClick={() => start.current()}
    >
      {ready ? (
        <span ref={words} className="doorstep-words">
          <i />
          <i />
          <canvas ref={canvas} className="wash" style={{ inset: -SPILL }} />
          {text}
        </span>
      ) : (
        <span className="doorstep-line">
          <PencilLine />
        </span>
      )}
    </button>
  );
}
