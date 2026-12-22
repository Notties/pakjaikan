import { type ReactNode, useEffect, useRef } from "react";
import { PencilLine } from "@/components/pencil-line";
import type { Dictionary } from "@/i18n/dictionary";
import { getScene } from "../effects/scene/scene";
import { useUnsent } from "../model/unsent.store";

export function Closing({
  text,
  links,
}: {
  text: Dictionary["closing"];
  links: ReactNode;
}) {
  const closingIndex = useUnsent((state) => state.closingIndex);
  const { writeAnother } = useUnsent.getState();
  const { messages, another } = text;
  const button = useRef<HTMLButtonElement>(null);

  // The tree steps back if these words reach it.
  useEffect(() => {
    const { current } = button;
    if (!current?.parentElement) return;
    const sizes = new ResizeObserver(() =>
      getScene()?.setWords(current.offsetTop + current.offsetHeight),
    );
    sizes.observe(current.parentElement);
    return () => sizes.disconnect();
  }, []);

  return (
    <>
      <div className="closing">
        <h2 data-arrive tabIndex={-1} className="closing-words">
          {messages[(closingIndex - 1 + messages.length) % messages.length]}
        </h2>
        <button ref={button} type="button" className="button" onClick={writeAnother}>
          {another}
          <PencilLine />
        </button>
      </div>
      <div className="foot">{links}</div>
    </>
  );
}
