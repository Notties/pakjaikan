import { useRef } from "react";
import type { Dictionary } from "@/i18n/dictionary";
import { traceLetter } from "../effects/trace-letter";
import { useUnsent } from "../model/unsent.store";

export function ReviewScreen({ dict }: { dict: Dictionary }) {
  const { recipient, content } = useUnsent();
  const { release, keepWriting } = useUnsent.getState();
  const sheet = useRef<HTMLDivElement>(null);

  const letGo = () => {
    if (sheet.current) release(traceLetter(sheet.current));
  };

  return (
    <div className="letter-stage">
      <div className="review-question">
        <h1 data-stage-heading tabIndex={-1} className="heading">
          {dict.review.heading}
        </h1>
        <p>{dict.review.body}</p>
      </div>

      <div ref={sheet} className="sheet letter-sheet">
        {recipient.trim() && (
          <p className="salutation">
            <span data-ink>
              {dict.writing.salutation} {recipient}
            </span>
          </p>
        )}
        <p data-ink className="letter-text">
          {content}
        </p>
      </div>

      <div className="actions actions-pinned">
        <button type="button" className="button-quiet" onClick={keepWriting}>
          {dict.review.keepWriting}
        </button>
        <button type="button" className="button-primary" onClick={letGo}>
          {dict.review.release}
        </button>
      </div>
    </div>
  );
}
