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
  const words = useRef<HTMLHeadingElement>(null);

  // The tree steps back if these words reach it.
  useEffect(() => {
    const { current } = words;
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
        <h2 ref={words} data-arrive tabIndex={-1} className="closing-words">
          {messages[(closingIndex - 1 + messages.length) % messages.length]}
        </h2>
      </div>
      {/* The button is where the one before it was, so a thumb can stay there. */}
      <div className="foot">
        <div className="spot">
          <button type="button" className="button next" onClick={writeAnother}>
            {another}
            <PencilLine />
          </button>
        </div>
        <div className="note" />
        <div className="under">{links}</div>
      </div>
    </>
  );
}
