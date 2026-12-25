import { useEffect, useRef } from "react";
import type { Dictionary } from "@/i18n/dictionary";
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
      <figure className="saying">
        <canvas ref={shade} aria-hidden="true" />
        <blockquote>{text.quote}</blockquote>
        <figcaption>{text.by}</figcaption>
      </figure>
    </>
  );
}
