import Link from "next/link";
import { useId } from "react";
import { LANG_NAMES, LANGS, type Lang } from "@/i18n";

/** Drawn like the speaker: one thin line, a little uneven. */
const GLOBE = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12.1 4.2c4.4.1 7.8 3.5 7.7 7.9-.1 4.3-3.5 7.7-7.9 7.6-4.3-.1-7.7-3.5-7.6-7.8.1-4.3 3.5-7.7 7.8-7.7Z" />
    <path d="M12.1 4.3c-2.3 2-3.4 4.7-3.3 7.8.1 3 1.2 5.6 3.2 7.5 2.2-2 3.3-4.6 3.3-7.6 0-3.1-1.1-5.7-3.2-7.7ZM4.5 11.9c5 .2 10 .2 15.1 0" />
  </svg>
);
const TICK = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6.2 12.6c1.4 1.2 2.6 2.6 3.7 4.2 2.2-3.8 4.8-7 8-9.7" />
  </svg>
);

interface Props {
  lang: Lang;
  label: string;
  open: boolean;
  onToggle: () => void;
}

/** Says which language this is. A press unfolds the languages below it. */
export function LanguageChoice({ lang, label, open, onToggle }: Props) {
  const listId = useId();

  return (
    <div className="languages">
      <button type="button" aria-expanded={open} aria-controls={listId} onClick={onToggle}>
        {GLOBE}
        {label}{" "}
        <span className="languages-now" lang={lang}>
          {LANG_NAMES[lang]}
        </span>
        <svg className="languages-fold" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6.9 10c1.5 1.9 3.2 3.5 5.2 4.8 1.9-1.4 3.6-3 5-4.9" />
        </svg>
      </button>
      <div id={listId} className="languages-list" data-open={open || undefined}>
        <ul>
          {LANGS.map((option) => (
            <li key={option}>
              {option === lang ? (
                <button type="button" lang={option} aria-current="true" onClick={onToggle}>
                  {LANG_NAMES[option]}
                  {TICK}
                </button>
              ) : (
                <Link href={`/${option}`} lang={option} hrefLang={option} scroll={false} replace>
                  {LANG_NAMES[option]}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
