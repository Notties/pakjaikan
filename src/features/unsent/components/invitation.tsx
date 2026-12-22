import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n/dictionary";
import { prefersReducedMotion } from "../effects/motion";

const EVERY = 9000;
const FADE = 1350;

/** An empty page asks something different every few seconds. */
export function Invitation({
  id,
  waiting,
  text,
}: {
  id: string;
  /** Nobody has started to write yet. */
  waiting: boolean;
  text: Dictionary["letter"];
}) {
  const [index, setIndex] = useState(0);
  const [away, setAway] = useState(false);
  const { invitations, here } = text;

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
    <div id={id} className="letter-text invitation">
      <p className="asks" data-away={away || undefined}>
        {invitations[index % invitations.length]}
      </p>
      <p className="here">{here}</p>
    </div>
  );
}
