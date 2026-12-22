import type { Metadata, Viewport } from "next";
import { DocumentHead } from "@/components/document-head";
import { languageAlternates, SITE_URL } from "@/lib/site";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title: "Unsent",
  description: "Words we never said. คำที่ไม่เคยได้พูด",
  alternates: { ...languageAlternates("th"), canonical: "/" },
  openGraph: { images: ["/og-en.png"] },
};

export const viewport: Viewport = { themeColor: "#F5F1E8" };

export default function EntryLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <DocumentHead />
      <body>{children}</body>
    </html>
  );
}
