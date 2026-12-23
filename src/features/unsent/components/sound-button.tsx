import { useEffect } from "react";
import { soundWithFirstTouch, turnSound, useSound } from "../effects/sound/sound";

/** The sound comes with the first touch. This turns it off, and on again. */
export function SoundButton({ label }: { label: string }) {
  const on = useSound((state) => state.on);
  useEffect(soundWithFirstTouch, []);

  return (
    <button
      type="button"
      className="sound"
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={() => turnSound(!on)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.6c1.1-.2 2.3-.1 3.5 0C9 8.3 10.5 7 12 5.7c.2 4.2.2 8.5 0 12.7-1.5-1.2-3-2.5-4.5-3.8-1.2.1-2.3.1-3.4 0C3.9 13 3.9 11.3 4 9.6Z" />
        <path
          d={
            on
              ? "M15 9.3c1.2 1.7 1.2 3.8 0 5.5M17.7 7c2.3 3.1 2.3 7 0 10.2"
              : "M15.3 9.7l4.7 4.8M20 9.6l-4.6 5"
          }
        />
      </svg>
    </button>
  );
}
