import type { ReactNode } from "react";
import { PencilLine } from "@/components/pencil-line";
import type { Dictionary } from "@/i18n/dictionary";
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

  return (
    <>
      <div className="closing">
        <h2 data-arrive tabIndex={-1} className="closing-words">
          {messages[(closingIndex - 1 + messages.length) % messages.length]}
        </h2>
        <button type="button" className="button" onClick={writeAnother}>
          {another}
          <PencilLine />
        </button>
      </div>
      <div className="foot">{links}</div>
    </>
  );
}
