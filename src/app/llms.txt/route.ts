import { getDictionary, LANGS } from "@/i18n";
import { absolute } from "@/lib/site";

export const dynamic = "force-static";

const LANGUAGE = { th: "Thai", en: "English" };

/** Tells language models what this site is, in the format of llmstxt.org. */
export function GET() {
  const { meta, privacy } = getDictionary("en");
  const link = (title: string, path: string, about: string) =>
    `- [${title}](${absolute(path)}): ${about}`;

  const text = `# Rest a While (พักใจกัน)

> ${meta.home.description}

- It is one page in Thai and English, drawn in pencil: two friends on a bench and a cat beside them. After a short opening, a letter can be written right away.
- Holding the button lets the letter go. Its words turn into birds and fly away, and they cannot be brought back.
- The page follows the clock of the device, with a tree by day and a street lamp at night.
- It is free, with no account, analytics, cookies or AI.
- It is a place to write. It is not treatment, and nobody reads the letters or answers them.

## Write

${LANGS.map((lang) => {
  const { name, meta } = getDictionary(lang);
  return link(`${name} (${LANGUAGE[lang]})`, `/${lang}`, meta.home.description);
}).join("\n")}

## Privacy and support

${privacy.sections[0].body[0]} The privacy page also says what the site cannot promise, and how to reach someone who listens.

${LANGS.map((lang) => {
  const { meta } = getDictionary(lang);
  return link(meta.privacy.title, `/${lang}/privacy`, meta.privacy.description);
}).join("\n")}
`;

  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
