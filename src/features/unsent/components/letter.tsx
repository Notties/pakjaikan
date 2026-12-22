import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { traceLetter } from "../effects/trace-letter";
import {
  canRelease,
  COUNT_VISIBLE_FROM,
  MAX_LETTER_LENGTH,
  useUnsent,
} from "../model/unsent.store";
import { QuietLinks } from "./quiet-links";

/** A second press sooner than this is a double click, not an answer. */
const DOUBLE_PRESS_MS = 500;

/** Asks browsers, keyboards and password tools to leave the letter alone. */
const PRIVATE_FIELD = {
  autoComplete: "off",
  autoCorrect: "off",
  spellCheck: false,
  "data-1p-ignore": true,
  "data-lpignore": "true",
  "data-gramm": "false",
} as const;

export function Letter({ lang, dict }: { lang: Lang; dict: Dictionary }) {
  const content = useUnsent((state) => state.content);
  const { setContent, release } = useUnsent.getState();
  // A new sheet unfolds. A draft that is being returned to is already open.
  const [unfolds] = useState(content === "");
  const [askedAt, setAskedAt] = useState<number | null>(null);
  const letter = useRef<HTMLTextAreaElement>(null);
  const letterId = useId();
  const guideId = useId();
  const countId = useId();
  const { guide, ...text } = dict.letter;

  useEffect(() => {
    const field = letter.current;
    if (!field) return;
    // Keep words typed before the page's JavaScript arrived. The store wins if
    // it has any: React may have emptied the field while it was starting up.
    if (!useUnsent.getState().content && field.value) setContent(field.value);
    // On touch screens this would throw up the keyboard over the guide.
    if (
      document.activeElement !== field &&
      window.matchMedia("(pointer: fine)").matches
    ) {
      field.setSelectionRange(field.value.length, field.value.length);
      field.focus({ preventScroll: true });
    }
  }, [setContent]);

  const asking = askedAt !== null;
  const left = MAX_LETTER_LENGTH - content.length;
  const showCount = content.length >= COUNT_VISIBLE_FROM;

  const press = (event: MouseEvent) => {
    if (askedAt === null) {
      // Puts a phone's keyboard away, so the whole sheet is in view.
      letter.current?.blur();
      setAskedAt(event.timeStamp);
    } else if (event.timeStamp - askedAt > DOUBLE_PRESS_MS && letter.current) {
      release(traceLetter(letter.current));
    }
  };

  const keepWriting = () => {
    setAskedAt(null);
    letter.current?.focus();
  };

  return (
    <div
      className="letter"
      onKeyDown={(event) => {
        if (asking && event.key === "Escape") keepWriting();
      }}
    >
      <div className={unfolds ? "letter-sheet unfolds" : "letter-sheet"}>
        <div className="folds" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <label htmlFor={letterId} className="sr-only">
          {text.label}
        </label>
        {/* The blank placeholder lets CSS hide the guide without JavaScript. */}
        <textarea
          ref={letter}
          id={letterId}
          data-arrive
          className="letter-text"
          value={content}
          maxLength={MAX_LETTER_LENGTH}
          placeholder=" "
          aria-describedby={showCount ? countId : guideId}
          onFocus={() => setAskedAt(null)}
          onChange={(event) => {
            setAskedAt(null);
            setContent(event.target.value);
          }}
          {...PRIVATE_FIELD}
        />
        {/* A letter to the visitor, which gives way to their own. */}
        <div id={guideId} className="letter-text guide">
          {guide.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </div>

      <div className="bar" data-asking={asking || undefined}>
        <div className="bar-note">
          <p role="status">{asking && text.warning}</p>
          {!asking && showCount && (
            <p id={countId}>
              {left > 0
                ? text.remaining.replace("{n}", left.toLocaleString("en"))
                : text.full}
            </p>
          )}
          {!asking && !showCount && <QuietLinks lang={lang} text={dict.links} />}
        </div>
        <div className="bar-actions">
          {asking && (
            <button type="button" className="button-quiet" onClick={keepWriting}>
              {text.keepWriting}
            </button>
          )}
          <button
            type="button"
            className="button-primary"
            disabled={!canRelease(content)}
            onClick={press}
          >
            {asking ? text.confirm : text.release}
          </button>
        </div>
      </div>
    </div>
  );
}
