import type { Metadata, Viewport } from "next";
import { DocumentHead } from "@/components/document-head";
import { InlineScript } from "@/components/inline-script";
import { NightWatch } from "@/components/night-watch";
import { NobodyHere } from "@/features/unsent/components/nobody-here";
import { getDictionary, LANGS } from "@/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: "ไม่เจอหน้านี้ / Page not found",
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  viewportFit: "cover",
};

/**
 * Before anything is painted: the language of the address, or else the one the
 * front door would choose. Without it both languages show.
 */
const LANGUAGE_BEFORE_PAINT = `{const e=document.documentElement,p=location.pathname.split("/")[1];e.dataset.speaks=e.lang=p==="th"||p==="en"?p:/^th/i.test(navigator.language)?"th":"en"}`;

const texts = LANGS.map((lang) => {
  const { name, nobody } = getDictionary(lang);
  return { lang, name, ...nobody };
});

export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <DocumentHead />
      <body>
        <InlineScript code={LANGUAGE_BEFORE_PAINT} />
        <NightWatch />
        <NobodyHere texts={texts} />
      </body>
    </html>
  );
}
