import { useEffect, useRef } from "react";
import type { Dictionary } from "@/i18n/dictionary";
import { GITHUB } from "@/lib/site";
import { shadeWithPencil } from "../effects/pencil-shade";
import { useSky } from "../effects/sky";

/** What the site is for, and a line from the one who made it, on pencil shading. */
export function About({ text }: { text: Dictionary["about"] }) {
  const shade = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = shade.current;
    if (!canvas) return;
    const draw = () => shadeWithPencil(canvas, useSky.getState().night);
    // Also says how big it is to begin with.
    const size = new ResizeObserver(draw);
    size.observe(canvas);
    const forgetSky = useSky.subscribe(draw);
    return () => {
      size.disconnect();
      forgetSky();
    };
  }, []);

  return (
    <>
      {text.body.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <div className="saying">
        <canvas ref={shade} aria-hidden="true" />
        <blockquote>{text.quote}</blockquote>
      </div>
      {/* In a tab of its own, because leaving this one would take the letter. */}
      <a className="maker" href={GITHUB} target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9.2 18.7c-4.3 1.3-4.3-2.2-6-2.6M15.2 21.3v-3.3c0-.9-.3-1.7-.8-2.3 2.7-.3 5.5-1.3 5.5-6 0-1.2-.4-2.3-1.3-3.3.4-1 .4-2.2-.1-3.2 0 0-1-.3-3.3 1.3-2-.5-4-.5-6 0C6.9 2.9 5.9 3.2 5.9 3.2c-.5 1-.5 2.2-.1 3.2-.9 1-1.3 2.1-1.3 3.3 0 4.7 2.8 5.7 5.5 6-.5.6-.8 1.4-.8 2.3v3.3" />
        </svg>
        GitHub
        <span className="sr-only">, {text.newTab}</span>
      </a>
    </>
  );
}
