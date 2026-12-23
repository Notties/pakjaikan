import { preload } from "react-dom";
import { InlineScript } from "@/components/inline-script";
import type { Lang } from "@/i18n";
import { FIRST_FONTS } from "@/lib/fonts";
import { NIGHT_BEFORE_PAINT } from "@/features/unsent/effects/sky";

const isDev = process.env.NODE_ENV === "development";

/**
 * The browser enforces this even if a dependency misbehaves: the page may only
 * talk to its own origin, and no form may be submitted anywhere. Pages are built
 * ahead with inline scripts from Next.js, so `script-src` cannot be stricter.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "form-action 'none'",
  "object-src 'none'",
  "base-uri 'none'",
].join("; ");

export function DocumentHead({ lang }: { lang?: Lang }) {
  for (const href of lang ? FIRST_FONTS[lang] : [])
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });

  return (
    // This is the App Router document head, which the rule mistakes for a page.
    // eslint-disable-next-line @next/next/no-head-element
    <head>
      <meta
        httpEquiv="Content-Security-Policy"
        content={CONTENT_SECURITY_POLICY}
      />
      <InlineScript code={NIGHT_BEFORE_PAINT} />
    </head>
  );
}
