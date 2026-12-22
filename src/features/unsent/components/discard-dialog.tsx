import { useId, type RefObject } from "react";
import type { Dictionary } from "@/i18n/dictionary";

interface Props {
  ref: RefObject<HTMLDialogElement | null>;
  text: Dictionary["discard"];
  onDiscard: () => void;
}

export function DiscardDialog({ ref, text, onDiscard }: Props) {
  const headingId = useId();
  const bodyId = useId();

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={headingId}
      aria-describedby={bodyId}
    >
      <h2 id={headingId} className="heading">
        {text.heading}
      </h2>
      <p id={bodyId}>{text.body}</p>
      <div className="dialog-actions">
        <button
          type="button"
          className="button-primary"
          onClick={() => ref.current?.close()}
        >
          {text.stay}
        </button>
        <button
          type="button"
          className="button-quiet"
          onClick={() => {
            ref.current?.close();
            onDiscard();
          }}
        >
          {text.confirm}
        </button>
      </div>
    </dialog>
  );
}
