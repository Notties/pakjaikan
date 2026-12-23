import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { LanguageLink } from "@/components/language-link";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { SoundButton } from "./sound-button";

interface Props {
  lang: Lang;
  text: Dictionary["more"];
  onPrivacy: () => void;
}

/**
 * Three dots, and a small box above them with everything else. Without its
 * scripts the dots lead to a page that has the same things.
 */
export function QuietLinks({ lang, text, onPrivacy }: Props) {
  const [open, setOpen] = useState(false);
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
          setOpen(!open);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5.4 12.1c.1-.1.2 0 .1.1M12 11.9c.1 0 .1.1 0 .2M18.6 12.1c0-.1.1 0 .1.1" />
        </svg>
      </Link>
      <div id={boxId} className="popover" data-open={open || undefined}>
        <SoundButton text={text.sound} />
        <LanguageLink lang={lang} />
        <Link
          href={privacy}
          prefetch={false}
          onNavigate={(event) => {
            event.preventDefault();
            setOpen(false);
            // The popup gives focus back to where it was, and this box is gone by then.
            dots.current?.focus();
            onPrivacy();
          }}
        >
          {text.privacy}
        </Link>
      </div>
    </nav>
  );
}
