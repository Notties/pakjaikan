import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UnsentExperience } from "@/features/unsent/components/unsent-experience";
import { getDictionary, isLang } from "@/i18n";
import { languageAlternates } from "@/lib/site";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return { alternates: languageAlternates(lang) };
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <UnsentExperience lang={lang} dict={getDictionary(lang)} />;
}
