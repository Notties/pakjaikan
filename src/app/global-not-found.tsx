import type { Metadata } from "next";
import Link from "next/link";
import { DocumentHead } from "@/components/document-head";
import "./globals.css";

export const metadata: Metadata = { title: "Page not found — Sit a While" };

export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <DocumentHead />
      <body>
        <main className="door">
          <h1 className="heading">
            There is no page here.
            <span lang="th" className="block">
              ไม่มีหน้านี้
            </span>
          </h1>
          <p className="door-links">
            <Link href="/th/" lang="th">
              กลับหน้าแรก
            </Link>
            <Link href="/en/">Return home</Link>
          </p>
        </main>
      </body>
    </html>
  );
}
