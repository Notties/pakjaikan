import { useEffect, useRef } from "react";
import type { Dictionary } from "@/i18n/dictionary";
import { prefersReducedMotion } from "../effects/motion";
import { getScene } from "../effects/scene/scene";
import { useUnsent } from "../model/unsent.store";

/** Milliseconds. Keep in step with `.fading-letter` in globals.css. */
const FADE = 1400;
const NOTHING_TO_SHOW = 500;

interface Props {
  text: Dictionary["releasing"];
  onDone: () => void;
}

export function ReleaseScreen({ text, onDone }: Props) {
  const picture = useUnsent((state) => state.picture);
  const host = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);

  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const finish = () => done.current();
    const scene = getScene();
    if (picture && scene && !prefersReducedMotion())
      return scene.release(picture, finish);

    // Without the scene, or with reduced motion, the words fade where they are.
    if (picture) {
      const { left, top, width, height, opacity } = picture;
      if (host.current)
        host.current.style.cssText = `--from:${opacity};left:${left}px;top:${top}px;width:${width}px;height:${height}px`;
      host.current?.append(picture.canvas);
    }
    const timer = setTimeout(finish, picture ? FADE : NOTHING_TO_SHOW);
    return () => {
      clearTimeout(timer);
      picture?.canvas.remove();
    };
  }, [picture]);

  return (
    <>
      <p data-arrive tabIndex={-1} role="status" className="sr-only">
        {text.status}
      </p>
      <div
        ref={host}
        className="fading-letter"
        aria-hidden="true"
        data-testid="fading-letter"
      />
    </>
  );
}
