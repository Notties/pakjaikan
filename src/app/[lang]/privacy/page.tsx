import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { getDictionary, isLang } from "@/i18n";
import { languageAlternates } from "@/lib/site";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return {
    title: getDictionary(lang).meta.privacyTitle,
    alternates: languageAlternates(lang, "privacy/"),
  };
}

export default async function PrivacyPage({
  params,
}: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const { privacy, languageLabel } = getDictionary(lang);
  const { support } = privacy;

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader
        lang={lang}
        languageLabel={languageLabel}
        path="privacy/"
        homeLink
      />
      <main className="prose">
        <h1 className="heading prose-title">{privacy.heading}</h1>
        {privacy.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>
        ))}
        <section id="support" className="support">
          <h2>{support.heading}</h2>
          <p>{support.body}</p>
          <p>
            {support.callBefore}
            <a href="tel:1323">1323</a>
            {support.callAfter}
          </p>
          <p>
            {support.elsewhereBefore}
            <a href="https://findahelpline.com/" rel="noreferrer">
              findahelpline.com
            </a>
            {support.elsewhereAfter}
          </p>
        </section>
        <Link href={`/${lang}/`} className="button-quiet prose-back">
          {privacy.back}
        </Link>
      </main>
    </div>
  );
}
