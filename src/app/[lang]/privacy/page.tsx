import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrivacyText, SupportText } from "@/components/about-text";
import { LanguageLink } from "@/components/language-link";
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
  const { name, privacy, support } = getDictionary(lang);

  return (
    <>
      <SiteHeader name={name} home={`/${lang}/`} />
      <main className="about prose">
        <h1 className="heading">{privacy.heading}</h1>
        <PrivacyText text={privacy} />
        <section id="support">
          <h2 className="heading">{support.heading}</h2>
          <SupportText text={support} />
        </section>
        <nav className="about-links">
          <Link href={`/${lang}/`}>{privacy.back}</Link>
          <LanguageLink lang={lang} path="privacy/" />
        </nav>
      </main>
    </>
  );
}
