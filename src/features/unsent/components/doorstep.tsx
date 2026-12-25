import { useEffect } from "react";
import { PencilLine } from "@/components/pencil-line";
import type { Dictionary } from "@/i18n/dictionary";

/**
 * A line draws itself while the page loads. If the browser wants a touch before
 * there can be sound, words come above it, and a touch anywhere starts the
 * opening.
 */
export function Doorstep({
  text,
  ready,
  onStart,
}: {
  text: Dictionary["doorstep"];
  ready: boolean;
  onStart: () => void;
}) {
  useEffect(() => {
    if (!ready) return;
    const onKey = ({ key, target }: KeyboardEvent) => {
      // The button answers these by itself.
      if (target instanceof HTMLButtonElement) return;
      if (key === "Enter" || key === " ") onStart();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [ready, onStart]);

  return (
    <button
      type="button"
      className="doorstep"
      data-ready={ready || undefined}
      disabled={!ready}
      onClick={onStart}
    >
      <span className="doorstep-words">
        {ready && text.start}
        <PencilLine />
      </span>
      <small>{ready && text.sound}</small>
    </button>
  );
}
