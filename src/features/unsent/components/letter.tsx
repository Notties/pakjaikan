import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { getFog } from "../effects/fog/fog";
import {
  fadingEdges,
  pictureLetter,
  whereIs,
  writingHeight,
} from "../effects/letter-picture";
import { prefersReducedMotion } from "../effects/motion";
import { createPuffs } from "../effects/puffs";
import { gust, pressWind } from "../effects/wind";
import { insertedRange } from "../model/inserted-range";
import {
  canRelease,
  COUNT_VISIBLE_FROM,
  MAX_LETTER_LENGTH,
  useUnsent,
} from "../model/unsent.store";
import { Invitation } from "./invitation";
import { LetGoButton } from "./let-go-button";
import { QuietLinks } from "./quiet-links";

/** Pasted text is just there. Only typed letters surface from the fog. */
const LONGEST_TYPED = 40;

/** Asks browsers, keyboards and password tools to leave the letter alone. */
const PRIVATE_FIELD = {
  autoComplete: "off",
  autoCorrect: "off",
  spellCheck: false,
  "data-1p-ignore": true,
  "data-lpignore": "true",
  "data-gramm": "false",
} as const;

/** Melts the ends of a long letter into the fog instead of cutting them. */
function softenEdges(field: HTMLTextAreaElement) {
  const { top, bottom } = fadingEdges(field);
  field.style.setProperty("--fade-top", `${top}px`);
  field.style.setProperty("--fade-bottom", `${bottom}px`);
}

/** Keeps a short letter in the middle of the page. A long one scrolls. */
function settle(field: HTMLTextAreaElement) {
  const space = (field.clientHeight - writingHeight(field)) / 2;
  field.style.paddingTop = `${Math.max(0, Math.floor(space))}px`;
  field.toggleAttribute(
    "data-long",
    field.scrollHeight > field.clientHeight + 2,
  );
  softenEdges(field);
}

interface Props {
  lang: Lang;
  dict: Dictionary;
  onWrite: () => void;
}

export function Letter({ lang, dict, onWrite }: Props) {
  const content = useUnsent((state) => state.content);
  const { setContent, release } = useUnsent.getState();
  const [asking, setAsking] = useState(false);
  const [holding, setHolding] = useState(false);
  const letter = useRef<HTMLTextAreaElement>(null);
  const puffHost = useRef<HTMLDivElement>(null);
  const puffs = useRef<ReturnType<typeof createPuffs> | null>(null);
  /** Positions of the newest letters, never the letters. */
  const typed = useRef<[from: number, to: number] | null>(null);
  const letterId = useId();
  const guideId = useId();
  const countId = useId();
  const text = dict.letter;

  useEffect(() => {
    const field = letter.current;
    if (!field) return;
    // Keep words typed before the page's JavaScript arrived. The store wins if
    // it has any: React may have emptied the field while it was starting up.
    if (!useUnsent.getState().content && field.value) setContent(field.value);
    // On touch screens this would throw up the keyboard over the invitation.
    if (
      document.activeElement !== field &&
      window.matchMedia("(pointer: fine)").matches
    ) {
      field.setSelectionRange(field.value.length, field.value.length);
      field.focus({ preventScroll: true });
    }
  }, [setContent]);

  useEffect(() => {
    const field = letter.current;
    if (!field) return;
    const sizes = new ResizeObserver(() => settle(field));
    sizes.observe(field);
    void document.fonts.ready.then(() => settle(field));
    return () => sizes.disconnect();
  }, []);

  useEffect(() => {
    if (!puffHost.current || prefersReducedMotion()) return;
    const made = createPuffs(puffHost.current);
    puffs.current = made;
    return () => {
      made.remove();
      puffs.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const field = letter.current;
    if (!field) return;
    settle(field);
    if (!typed.current) return;
    const boxes = whereIs(field, ...typed.current).slice(-2);
    typed.current = null;
    for (const box of boxes) puffs.current?.lift(box);
    const newest = boxes.at(-1);
    if (newest)
      getFog()?.write(newest.right, newest.top + newest.height / 2);
  }, [content]);

  const letGo = () => {
    const field = letter.current;
    if (!field) return;
    field.blur();
    gust();
    release(
      pictureLetter(
        field,
        getFog()?.size ?? {
          width: window.innerWidth,
          height: window.innerHeight,
        },
      ),
    );
  };

  const hold = (amount: number, button: DOMRect) => {
    const field = letter.current;
    pressWind(amount);
    if (!field || prefersReducedMotion()) return;
    field.style.transform = amount
      ? `translateY(${amount ** 2 * 7}px) scale(${1 - amount * 0.025})`
      : "";
    field.style.opacity = `${1 - amount * 0.45}`;
    getFog()?.gather(
      button.left + button.width / 2,
      button.top + button.height / 2,
      amount,
    );
  };

  const keepWriting = () => {
    setAsking(false);
    letter.current?.focus();
  };

  const left = MAX_LETTER_LENGTH - content.length;
  const showCount = content.length >= COUNT_VISIBLE_FROM;
  const warn = asking || holding;

  return (
    <div
      className="letter"
      onKeyDown={(event) => {
        if (asking && event.key === "Escape") keepWriting();
      }}
    >
      <div className="letter-field">
        <label htmlFor={letterId} className="sr-only">
          {text.label}
        </label>
        {/* The blank placeholder lets CSS hide the invitation without JavaScript. */}
        <textarea
          ref={letter}
          id={letterId}
          data-arrive
          className="letter-text"
          value={content}
          maxLength={MAX_LETTER_LENGTH}
          placeholder=" "
          aria-describedby={showCount ? countId : guideId}
          onFocus={() => setAsking(false)}
          onScroll={(event) => softenEdges(event.currentTarget)}
          onChange={(event) => {
            const { value } = event.target;
            const [from, to] = insertedRange(content, value);
            typed.current =
              to > from && to - from < LONGEST_TYPED ? [from, to] : null;
            setAsking(false);
            setContent(value);
            onWrite();
          }}
          {...PRIVATE_FIELD}
        />
        <Invitation id={guideId} waiting={content === ""} text={text} />
      </div>
      <div ref={puffHost} className="puffs" aria-hidden="true" />

      {/* The button never moves: what comes and goes is stacked above it. */}
      <div className="foot">
        {asking && (
          <button type="button" className="button-small" onClick={keepWriting}>
            {text.keepWriting}
          </button>
        )}
        <LetGoButton
          text={text}
          disabled={!canRelease(content)}
          asking={asking}
          onAsk={() => {
            // Puts a phone's keyboard away, so the whole letter is in view.
            letter.current?.blur();
            setAsking(true);
          }}
          onHold={hold}
          onHoldingChange={setHolding}
          onRelease={letGo}
        />
        {/* Both notes share one place, so the longer one sets the height. */}
        <div className="note" data-warn={warn || undefined}>
          <p role="status">{warn && text.warning}</p>
          <p id={countId} className="note-kept" data-count={showCount || undefined}>
            {!showCount
              ? text.kept
              : left > 0
                ? text.remaining.replace("{n}", left.toLocaleString("en"))
                : text.full}
          </p>
        </div>
        <QuietLinks lang={lang} text={dict.links} />
      </div>
    </div>
  );
}
