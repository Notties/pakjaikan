import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { DocumentHead } from "@/components/document-head";
import { NightWatch } from "@/components/night-watch";
import { DraftGuard } from "@/features/unsent/components/draft-guard";
import { isLang, LANGS } from "@/i18n";
import { SITE_URL } from "@/lib/site";
import "../globals.css";

export const dynamicParams = false;

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  referrer: "no-referrer",
  robots: { index: true, follow: true, "max-image-preview": "large" },
};

export default async function LangLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();

  return (
    <html lang={lang} suppressHydrationWarning>
      <DocumentHead lang={lang} />
      <body>
        <DraftGuard />
        <NightWatch />
        {children}
      </body>
    </html>
  );
}
