"use client";

/**
 * Runs while the browser reads the page, before anything is painted. React
 * would warn about a script it renders later, so there it is plain text. Only
 * for code written here, never for anything someone typed.
 */
export function InlineScript({ code }: { code: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: code }}
    />
  );
}
