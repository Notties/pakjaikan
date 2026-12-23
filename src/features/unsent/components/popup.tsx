"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { prefersReducedMotion } from "../effects/motion";

interface Props {
  title: string;
  /** On the button that puts it away. */
  close: string;
  onClosed: () => void;
  children: ReactNode;
}

/** Fades in over the middle of the page, slowly. A touch beside it puts it away. */
export function Popup({ title, close, onClosed, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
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

  return (
    <dialog
      ref={dialog}
      className="popup"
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
        // What is inside fills it, so only the space around it is the dialog itself.
        if (event.target === dialog.current) leave();
      }}
    >
      <div className="popup-inside">
        <h2 ref={heading} id={titleId} tabIndex={-1} className="heading">
          {title}
        </h2>
        <div className="popup-body prose">{children}</div>
        <button type="button" className="popup-close" onClick={leave}>
          {close}
        </button>
      </div>
    </dialog>
  );
}
