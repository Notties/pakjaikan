import Link from "next/link";
import { LanguageLink } from "@/components/language-link";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";

export type SheetName = "privacy" | "support";

interface Props {
  lang: Lang;
  text: Dictionary["links"];
  onOpen: (sheet: SheetName) => void;
}

/** Links to real pages, which open over the letter once the page has loaded. */
export function QuietLinks({ lang, text, onOpen }: Props) {
  const opens = (sheet: SheetName) => ({
    prefetch: false,
    onNavigate: (event: { preventDefault: () => void }) => {
      event.preventDefault();
      onOpen(sheet);
    },
  });
  return (
    <nav className="quiet-links">
      <Link href={`/${lang}/privacy/`} {...opens("privacy")}>
        {text.privacy}
      </Link>
      <Link href={`/${lang}/privacy/#support`} {...opens("support")}>
        {text.support}
      </Link>
      <LanguageLink lang={lang} />
    </nav>
  );
}
