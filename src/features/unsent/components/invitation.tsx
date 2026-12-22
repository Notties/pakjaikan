import { type Ref, useEffect, useState } from "react";
import { prefersReducedMotion } from "../effects/motion";

const EVERY = 12_000;
const FADE = 1450;

/** An empty page asks something different every few seconds. */
export function Invitation({
  id,
  mark,
  waiting,
  invitations,
}: {
  id: string;
  /** Where the pencil waits. */
  mark: Ref<HTMLElement>;
  /** Nobody has started to write yet. */
  waiting: boolean;
  invitations: string[];
}) {
  const [index, setIndex] = useState(0);
  const [away, setAway] = useState(false);

  useEffect(() => {
    if (!waiting || prefersReducedMotion()) return;
    let change: ReturnType<typeof setTimeout>;
    const timer = setInterval(() => {
      if (document.hidden) return;
      setAway(true);
      change = setTimeout(() => {
        setIndex((current) => current + 1);
        setAway(false);
      }, FADE);
    }, EVERY);
    return () => {
      clearInterval(timer);
      clearTimeout(change);
      setAway(false);
    };
  }, [waiting]);

  return (
    <div className="letter-text invitation">
      <p>
        <span id={id} data-away={away || undefined}>
          {invitations[index % invitations.length]}
        </span>
        <i ref={mark} aria-hidden="true" />
      </p>
    </div>
  );
}
