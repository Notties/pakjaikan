import { useEffect, useId, useRef } from "react";
import type { Dictionary } from "@/i18n/dictionary";
import { moveSheet } from "../effects/sheet-transition";
import {
  canReview,
  COUNT_VISIBLE_FROM,
  hasDraft,
  MAX_LETTER_LENGTH,
  MAX_RECIPIENT_LENGTH,
  useUnsent,
} from "../model/unsent.store";
import { DiscardDialog } from "./discard-dialog";

/** Asks browsers, keyboards and password tools to leave the letter alone. */
const PRIVATE_FIELD = {
  autoComplete: "off",
  autoCorrect: "off",
  spellCheck: false,
  "data-1p-ignore": true,
  "data-lpignore": "true",
  "data-gramm": "false",
} as const;

export function WritingScreen({ dict }: { dict: Dictionary }) {
  const { recipient, content } = useUnsent();
  const { setRecipient, setContent, review, discard } = useUnsent.getState();
  const letter = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const recipientId = useId();
  const contentId = useId();
  const countId = useId();
  const text = dict.writing;

  // Continue at the end of the draft after reading it over.
  useEffect(() => {
    const field = letter.current;
    field?.setSelectionRange(field.value.length, field.value.length);
  }, []);

  // Browsers with `field-sizing` grow the letter in CSS.
  useEffect(() => {
    const field = letter.current;
    if (!field || CSS.supports("field-sizing", "content")) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [content]);

  const left = MAX_LETTER_LENGTH - content.length;
  const showCount = content.length >= COUNT_VISIBLE_FROM;

  const leave = () => {
    if (hasDraft(useUnsent.getState())) dialog.current?.showModal();
    else moveSheet(discard);
  };

  return (
    <div className="letter-stage">
      <h1 data-stage-heading tabIndex={-1} className="sr-only">
        {text.heading}
      </h1>

      <div className="sheet letter-sheet">
        <div className="salutation">
          <label htmlFor={recipientId}>
            <span aria-hidden="true">{text.salutation}</span>
            <span className="sr-only">{text.recipientLabel}</span>
          </label>
          <input
            id={recipientId}
            type="text"
            value={recipient}
            maxLength={MAX_RECIPIENT_LENGTH}
            placeholder={text.recipientPlaceholder}
            onChange={(event) => setRecipient(event.target.value)}
            {...PRIVATE_FIELD}
          />
        </div>
        <label htmlFor={contentId} className="sr-only">
          {text.contentLabel}
        </label>
        <textarea
          ref={letter}
          id={contentId}
          data-letter
          className="letter-text"
          value={content}
          maxLength={MAX_LETTER_LENGTH}
          placeholder={text.contentPlaceholder}
          aria-describedby={showCount ? countId : undefined}
          onChange={(event) => setContent(event.target.value)}
          {...PRIVATE_FIELD}
        />
      </div>

      <div className="actions">
        <button type="button" className="button-quiet" onClick={leave}>
          {text.back}
        </button>
        {showCount && (
          <p id={countId} className="count">
            {left > 0
              ? text.remaining.replace("{n}", left.toLocaleString("en"))
              : text.full}
          </p>
        )}
        <button
          type="button"
          className="button-primary"
          disabled={!canReview(content)}
          onClick={review}
        >
          {text.next}
        </button>
      </div>

      <DiscardDialog
        ref={dialog}
        text={dict.discard}
        onDiscard={() => moveSheet(discard)}
      />
    </div>
  );
}
