import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { DocumentHead } from "@/components/document-head";
import { DraftGuard } from "@/features/unsent/components/draft-guard";
import { FogBackdrop } from "@/features/unsent/components/fog-backdrop";
import { getDictionary, isLang, LANGS } from "@/i18n";
import { SITE_URL } from "@/lib/site";
import "../globals.css";

export const dynamicParams = false;

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export const viewport: Viewport = {
  themeColor: "#EEF3F5",
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const { meta } = getDictionary(lang);

  return {
    metadataBase: SITE_URL,
    title: meta.title,
    description: meta.description,
    referrer: "no-referrer",
    openGraph: {
      type: "website",
      siteName: "Unsent",
      title: meta.title,
      description: meta.description,
      locale: lang === "th" ? "th_TH" : "en_US",
      images: [{ url: `/og-${lang}.jpg`, width: 1200, height: 630, alt: meta.title }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function LangLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();

  return (
    <html lang={lang}>
      <DocumentHead />
      <body>
        <DraftGuard />
        <FogBackdrop />
        {children}
      </body>
    </html>
  );
}
