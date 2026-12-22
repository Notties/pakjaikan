import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionary";
import { getFog } from "../effects/fog/fog";
import { prefersReducedMotion } from "../effects/motion";
import { useUnsent } from "../model/unsent.store";

/** Milliseconds. Keep in step with `.fading-letter` in globals.css. */
const FADE = 1400;
const NOTHING_TO_SHOW = 500;

interface Props {
  dict: Dictionary;
  /** The letter has gone. `skipped` when someone did not want to wait. */
  onDone: (skipped: boolean) => void;
}

export function ReleaseScreen({ dict, onDone }: Props) {
  const picture = useUnsent((state) => state.picture);
  const host = useRef<HTMLDivElement>(null);
  // With reduced motion or no fog, the words fade where they are.
  const [flows] = useState(() => !prefersReducedMotion() && getFog() !== null);
  const done = useRef(onDone);

  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const finish = () => done.current(false);
    const fog = getFog();
    if (picture && flows && fog) return fog.release(picture, finish);

    if (picture) host.current?.append(picture.canvas);
    const timer = setTimeout(finish, picture ? FADE : NOTHING_TO_SHOW);
    return () => {
      clearTimeout(timer);
      picture?.canvas.remove();
    };
  }, [picture, flows]);

  return (
    <>
      <p data-arrive tabIndex={-1} role="status" className="sr-only">
        {dict.releasing.status}
      </p>
      {picture && !flows && (
        <div
          ref={host}
          aria-hidden="true"
          data-testid="fading-letter"
          className="fading-letter"
          style={{ opacity: picture.opacity }}
        />
      )}
      <button
        type="button"
        className="button-small skip"
        onClick={() => onDone(true)}
      >
        {dict.releasing.skip}
      </button>
    </>
  );
}
