import Link from "next/link";

/** Plain links, so choosing a language works before any script has loaded. */
export function LanguageDoor() {
  return (
    <main className="door">
      <h1 className="wordmark door-mark">unsent.</h1>
      <p className="door-links">
        <Link href="/th/" lang="th" hrefLang="th">
          ภาษาไทย
        </Link>
        <Link href="/en/" lang="en" hrefLang="en">
          English
        </Link>
      </p>
    </main>
  );
}
