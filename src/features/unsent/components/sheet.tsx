"use client";

import {
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { prefersReducedMotion } from "../effects/motion";

/** Pixels pulled down before the sheet goes on by itself. */
const FAR = 90;
/** A quick flick needs less: pixels, and pixels per millisecond. */
const FLICK = 24;
const QUICK = 0.5;

interface Props {
  title: string;
  /** On the button that puts the sheet away. */
  close: string;
  onClosed: () => void;
  children: ReactNode;
}

/** Slides up over the letter, slowly, and can be pulled back down. */
export function Sheet({ title, close, onClosed, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const pull = useRef<{ from: number; at: number } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const titleId = useId();

  useEffect(() => {
    dialog.current?.showModal();
    heading.current?.focus({ preventScroll: true });
  }, []);

  const leave = () => {
    if (prefersReducedMotion()) dialog.current?.close();
    else setLeaving(true);
  };

  const pullTo = (distance: number) =>
    dialog.current?.style.setProperty("--pull", `${Math.max(0, distance)}px`);

  const letGo = (event: PointerEvent) => {
    if (!pull.current) return;
    const { from, at } = pull.current;
    pull.current = null;
    dialog.current?.removeAttribute("data-pulling");
    const distance = event.clientY - from;
    const speed = distance / Math.max(1, event.timeStamp - at);
    if (distance > FAR || (distance > FLICK && speed > QUICK)) leave();
    else pullTo(0);
  };

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby={titleId}
      data-leaving={leaving || undefined}
      onClose={onClosed}
      onCancel={(event) => {
        event.preventDefault();
        leave();
      }}
      onAnimationEnd={(event) => {
        if (leaving && event.target === dialog.current) dialog.current.close();
      }}
      onClick={(event) => {
        // Only the space around the sheet has the dialog itself as its target.
        if (
          event.target === dialog.current &&
          event.clientY < dialog.current.getBoundingClientRect().top
        )
          leave();
      }}
    >
      <div
        className="sheet-grip"
        onPointerDown={(event) => {
          pull.current = { from: event.clientY, at: event.timeStamp };
          event.currentTarget.setPointerCapture(event.pointerId);
          dialog.current?.setAttribute("data-pulling", "");
        }}
        onPointerMove={(event) => {
          if (pull.current) pullTo(event.clientY - pull.current.from);
        }}
        onPointerUp={letGo}
        onPointerCancel={letGo}
      >
        <h2 ref={heading} id={titleId} tabIndex={-1} className="heading">
          {title}
        </h2>
      </div>
      <div className="sheet-body prose">{children}</div>
      <button type="button" className="sheet-close" onClick={leave}>
        {close}
      </button>
    </dialog>
  );
}
