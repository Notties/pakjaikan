import {
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { Dictionary } from "@/i18n/dictionary";
import {
  fadingEdges,
  pictureLetter,
  writingHeight,
} from "../effects/letter-picture";
import { getScene } from "../effects/scene/scene";
import type { Mark } from "../effects/sound/lead";
import { sound } from "../effects/sound/sound";
import { startWritingPencil, type WritingPencil } from "../effects/writing-pencil";
import { insertedRange } from "../model/inserted-range";
import {
  canRelease,
  COUNT_VISIBLE_FROM,
  MAX_LETTER_LENGTH,
  useUnsent,
} from "../model/unsent.store";
import { Aside } from "./aside";
import { Invitation } from "./invitation";
import { LetGoButton } from "./let-go-button";

/** Milliseconds. Longer than the change of size in `.letter-text`. */
const RESIZING = 900;
/** Pasted text is just there. Only typed letters are written out. */
const LONGEST_TYPED = 12;

/** Asks browsers, keyboards and password tools to leave the letter alone. */
const PRIVATE_FIELD = {
  autoComplete: "off",
  autoCorrect: "off",
  spellCheck: false,
  "data-1p-ignore": true,
  "data-lpignore": "true",
  "data-gramm": "false",
} as const;

/** All that the sound learns about what was typed. */
const markOf = (typed: string): Mark =>
  typed.trim() ? "letter" : typed.includes("\n") ? "line" : "space";

/** Fades the ends of a long letter instead of cutting them. */
function softenEdges(field: HTMLTextAreaElement) {
  const { top, bottom } = fadingEdges(field);
  field.style.setProperty("--fade-top", `${top}px`);
  field.style.setProperty("--fade-bottom", `${bottom}px`);
}

/** Keeps the line being written in view while the letter changes size. */
function stayAtEnd(field: HTMLTextAreaElement) {
  if (field.selectionEnd < field.value.length - 1) return;
  const until = performance.now() + RESIZING;
  const step = () => {
    field.scrollTop = field.scrollHeight;
    if (field.isConnected && performance.now() < until)
      requestAnimationFrame(step);
  };
  step();
}

/** The words are centred, so they end as far from the bottom as they start. */
function tellScene(field: HTMLTextAreaElement, lead: number) {
  const box = field.parentElement;
  getScene()?.setWords(
    field.value && box ? box.offsetTop + box.offsetHeight - lead : null,
  );
}

/**
 * Keeps a short letter in the middle of its space. One that outgrows it is
 * written a little smaller, and scrolls.
 */
function settle(field: HTMLTextAreaElement) {
  const wasLong = field.hasAttribute("data-long");
  // Too long at the smaller size is too long at the usual one: no need to measure.
  if (wasLong && field.scrollHeight > field.clientHeight + 2) {
    tellScene(field, 0);
    return softenEdges(field);
  }
  const space = field.clientHeight - writingHeight(field);
  field.toggleAttribute("data-long", space < 0);
  const lead = Math.max(0, Math.floor(space / 2));
  field.style.setProperty("--lead", `${lead}px`);
  tellScene(field, lead);
  if (space < 0 && !wasLong) stayAtEnd(field);
  softenEdges(field);
}

interface Props {
  text: Dictionary["letter"];
  links: ReactNode;
  /** The opening is over. Until then nothing can be written. */
  ready: boolean;
  onWrite: () => void;
}

export function Letter({ text, links, ready, onWrite }: Props) {
  const content = useUnsent((state) => state.content);
  const { setContent, release } = useUnsent.getState();
  const [asking, setAsking] = useState(false);
  const [holding, setHolding] = useState(false);
  const letter = useRef<HTMLTextAreaElement>(null);
  const mark = useRef<HTMLElement>(null);
  const writingHost = useRef<HTMLDivElement>(null);
  const writing = useRef<WritingPencil>(null);
  const typed = useRef<{ from: number; to: number }>(null);
  const letterId = useId();
  const guideId = useId();
  const countId = useId();

  useEffect(() => {
    const field = letter.current;
    if (!field) return;
    // Keep words typed before the page's JavaScript arrived. The store wins if
    // it has any: React may have emptied the field while it was starting up.
    if (!useUnsent.getState().content && field.value) setContent(field.value);
  }, [setContent]);

  useEffect(() => {
    const field = letter.current;
    if (!field || !ready) return;
    // On touch screens this would throw up the keyboard over the invitation.
    if (
      document.activeElement !== field &&
      window.matchMedia("(pointer: fine)").matches
    ) {
      field.setSelectionRange(field.value.length, field.value.length);
      field.focus({ preventScroll: true });
    }
  }, [ready]);

  useEffect(() => {
    const field = letter.current;
    if (!field || !writingHost.current || !mark.current) return;
    const pencil = startWritingPencil(field, writingHost.current, mark.current);
    writing.current = pencil;
    const settleAll = () => {
      settle(field);
      pencil?.follow();
    };
    const sizes = new ResizeObserver(settleAll);
    sizes.observe(field);
    void document.fonts.ready.then(() => {
      if (field.isConnected) settleAll();
    });
    return () => {
      sizes.disconnect();
      pencil?.stop();
      writing.current = null;
      getScene()?.hold(0);
      getScene()?.setWords(null);
    };
  }, []);

  useLayoutEffect(() => {
    if (!letter.current) return;
    settle(letter.current);
    writing.current?.write(typed.current);
    typed.current = null;
  }, [content]);

  const letGo = () => {
    const field = letter.current;
    if (!field) return;
    field.blur();
    sound.release();
    release(
      pictureLetter(field, {
        width: window.innerWidth,
        height: window.innerHeight,
      }),
    );
  };

  const hold = (amount: number) => {
    getScene()?.hold(amount);
    sound.hold(amount);
    if (letter.current)
      letter.current.style.opacity = amount ? `${1 - amount * 0.3}` : "";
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
          onKeyDown={(event) => {
            if (event.key === "Enter") getScene()?.flick();
          }}
          onScroll={(event) => softenEdges(event.currentTarget)}
          onChange={(event) => {
            const { value } = event.target;
            const [from, to] = insertedRange(content, value);
            const added = to - from;
            // Nothing else changed, and it is short enough to be typing.
            if (
              added > 0 &&
              added <= LONGEST_TYPED &&
              added === value.length - content.length
            ) {
              typed.current = { from, to };
              sound.write(markOf(value.slice(from, to)));
            }
            if (value.length < content.length) sound.write("erase");
            setAsking(false);
            setContent(value);
            getScene()?.write();
            onWrite();
          }}
          {...PRIVATE_FIELD}
        />
        <Invitation
          id={guideId}
          mark={mark}
          waiting={ready && content === ""}
          invitations={text.invitations}
        />
      </div>

      <div ref={writingHost} className="writing" aria-hidden="true" data-testid="writing" />

      <div className="foot">
        <div className="spot">
          <Aside lines={text.asides} />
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
        </div>
        <div className="note">
          <p role="status">{warn && <span className="fades-in">{text.warning}</span>}</p>
          {showCount && !warn && (
            <p id={countId}>
              {left > 0
                ? text.remaining.replace("{n}", left.toLocaleString("en"))
                : text.full}
            </p>
          )}
        </div>
        <div className="under" data-asking={asking || undefined}>
          {asking && (
            <button type="button" className="button-small" onClick={keepWriting}>
              {text.keepWriting}
            </button>
          )}
          {links}
        </div>
      </div>
    </div>
  );
}
