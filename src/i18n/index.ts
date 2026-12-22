import { en } from "./en";
import { th } from "./th";

export const LANGS = ["th", "en"] as const;
export type Lang = (typeof LANGS)[number];

const dictionaries = { th, en };

export const isLang = (value: string): value is Lang =>
  (LANGS as readonly string[]).includes(value);

export const getDictionary = (lang: Lang) => dictionaries[lang];
