import type { Metadata, Viewport } from "next";
import { DocumentHead } from "@/components/document-head";
import { languageAlternates, SITE_URL } from "@/lib/site";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title: "Sit a While — นั่งพักก่อน",
  description: "Words we never said. คำที่ไม่เคยได้พูด",
  alternates: { ...languageAlternates("th"), canonical: "/" },
  openGraph: { images: ["/og-en.jpg"] },
};

export const viewport: Viewport = { themeColor: "#FFFFFF" };

export default function EntryLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <DocumentHead />
      <body>{children}</body>
    </html>
  );
}
