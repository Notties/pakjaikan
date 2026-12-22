import { useEffect } from "react";
import type { LetterTrace, Rect } from "../model/unsent.store";

const FADE_MS = 1400;

const place = ({ x, y, width, height }: Rect) => ({
  left: x,
  top: y,
  width,
  height,
});

/** The still version: the page and its lines fade where they are. */
export function FadingSheet({
  trace,
  onDone,
}: {
  trace: LetterTrace;
  onDone: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onDone, FADE_MS);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div
      aria-hidden="true"
      data-testid="fading-sheet"
      className="fading-sheet"
      style={{ animationDuration: `${FADE_MS}ms` }}
    >
      <div className="sheet" style={place(trace.sheet)} />
      {trace.lines.map((line, index) => (
        <div key={index} className="fading-line" style={place(line)} />
      ))}
    </div>
  );
}
