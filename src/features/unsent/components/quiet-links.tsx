import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { LanguageChoice } from "./language-choice";
import { SoundButton } from "./sound-button";

/** Drawn like the speaker: one thin line, a little uneven. */
const HEART = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 19c-4.2-2.9-7.3-5.8-7.4-9.2-.1-2.5 1.7-4.3 3.8-4.3 1.6 0 2.9 1 3.7 2.7.7-1.7 2-2.8 3.7-2.7 2.2 0 3.8 1.9 3.7 4.3-.2 3.4-3.2 6.4-7.5 9.2Z" />
  </svg>
);
const LOCK = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6.3 10.8c3.8-.2 7.6-.2 11.5 0 .3 2.8.3 5.5-.1 8.2-3.8.2-7.5.2-11.3 0-.3-2.7-.3-5.5-.1-8.2Z" />
    <path d="M8.5 10.6c-.3-3.7.8-6 3.6-6.1 2.7 0 3.8 2.3 3.5 6.1M12 14v2.1" />
  </svg>
);

interface Props {
  lang: Lang;
  text: Dictionary["more"];
  onAbout: () => void;
  onPrivacy: () => void;
}

/**
 * Three dots, and a small box above them with everything else. Without its
 * scripts the dots lead to the privacy page, which has the other language too.
 */
export function QuietLinks({ lang, text, onAbout, onPrivacy }: Props) {
  const [open, setOpen] = useState(false);
  const [languages, setLanguages] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const dots = useRef<HTMLAnchorElement>(null);
  const boxId = useId();
  const privacy = `/${lang}/privacy`;

  useEffect(() => {
    if (!open) return;
    const onPress = (event: PointerEvent) => {
      if (!nav.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      dots.current?.focus();
    };
    document.addEventListener("pointerdown", onPress);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPress);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const leaveFor = (popup: () => void) => {
    setOpen(false);
    // The popup gives focus back to where it was, and this box is gone by then.
    dots.current?.focus();
    popup();
  };

  return (
    <nav
      ref={nav}
      className="quiet-links"
      onBlur={({ relatedTarget }) => {
        if (relatedTarget && !nav.current?.contains(relatedTarget)) setOpen(false);
      }}
    >
      <Link
        ref={dots}
        className="dots"
        href={privacy}
        prefetch={false}
        aria-label={text.label}
        aria-expanded={open}
        aria-controls={boxId}
        onNavigate={(event) => {
          event.preventDefault();
          setLanguages(false);
          setOpen(!open);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5.4 12.1c.1-.1.2 0 .1.1M12 11.9c.1 0 .1.1 0 .2M18.6 12.1c0-.1.1 0 .1.1" />
        </svg>
      </Link>
      <div id={boxId} className="popover" data-open={open || undefined}>
        <SoundButton text={text.sound} />
        <LanguageChoice
          lang={lang}
          label={text.language}
          open={languages}
          onToggle={() => setLanguages(!languages)}
        />
        <button type="button" onClick={() => leaveFor(onAbout)}>
          {HEART}
          {text.about}
        </button>
        <Link
          href={privacy}
          prefetch={false}
          onNavigate={(event) => {
            event.preventDefault();
            leaveFor(onPrivacy);
          }}
        >
          {LOCK}
          {text.privacy}
        </Link>
      </div>
    </nav>
  );
}
