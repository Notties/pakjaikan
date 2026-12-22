import { getDictionary, type Lang, LANGS } from "@/i18n";
import { absolute, shareImage } from "@/lib/site";

/** Says what the site is in the words of schema.org, for search engines. */
export function SiteFacts({ lang }: { lang: Lang }) {
  const { name, meta } = getDictionary(lang);
  const home = absolute("/");
  const others = LANGS.filter((other) => other !== lang);
  const site = {
    name,
    alternateName: others.map((other) => getDictionary(other).name),
    description: meta.home.description,
  };
  const facts = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${home}#site`, url: home, inLanguage: LANGS, ...site },
      {
        "@type": "WebApplication",
        "@id": `${home}#app`,
        url: absolute(`/${lang}`),
        inLanguage: lang,
        ...site,
        image: absolute(shareImage(lang)),
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: 0, priceCurrency: "THB" },
        isPartOf: { "@id": `${home}#site` },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      // Only words from src/i18n, never anything someone typed.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(facts).replace(/</g, "\\u003c"),
      }}
    />
  );
}
