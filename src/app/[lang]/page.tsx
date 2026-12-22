import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFacts } from "@/components/site-facts";
import { UnsentExperience } from "@/features/unsent/components/unsent-experience";
import { getDictionary, isLang } from "@/i18n";
import { pageMetadata } from "@/lib/site";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return pageMetadata(lang, "");
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <>
      <SiteFacts lang={lang} />
      <UnsentExperience lang={lang} dict={getDictionary(lang)} />
    </>
  );
}
