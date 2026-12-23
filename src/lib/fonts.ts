import type { Lang } from "@/i18n";

/** Written out one by one, because the build has to find each file. */
const MALI_LATIN = new URL("../fonts/mali-latin-400.woff2", import.meta.url);
const MALI_LATIN_500 = new URL("../fonts/mali-latin-500.woff2", import.meta.url);
const MALI_THAI = new URL("../fonts/mali-thai-400.woff2", import.meta.url);
const MALI_THAI_500 = new URL("../fonts/mali-thai-500.woff2", import.meta.url);
const ANUPHAN_LATIN = new URL("../fonts/anuphan-latin.woff2", import.meta.url);
const ANUPHAN_THAI = new URL("../fonts/anuphan-thai.woff2", import.meta.url);

/**
 * The files the first screen needs, so the browser fetches them along with the
 * page instead of after its styles. Spaces come from the Latin files, and each
 * page has a link in the other language. `warmUp` fetches the rest later.
 */
export const FIRST_FONTS: Record<Lang, readonly string[]> = {
  th: [MALI_THAI, MALI_THAI_500, MALI_LATIN, ANUPHAN_THAI, ANUPHAN_LATIN].map(String),
  en: [MALI_LATIN, MALI_LATIN_500, ANUPHAN_LATIN, ANUPHAN_THAI].map(String),
};
