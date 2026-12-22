import Link from "next/link";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";

export function QuietLinks({
  lang,
  text,
}: {
  lang: Lang;
  text: Dictionary["links"];
}) {
  return (
    <nav className="quiet-links">
      <Link href={`/${lang}/privacy/`}>{text.privacy}</Link>
      <Link href={`/${lang}/privacy/#support`}>{text.support}</Link>
    </nav>
  );
}
