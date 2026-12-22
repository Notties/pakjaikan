import { LanguageDoor } from "@/components/language-door";

// A static host cannot read Accept-Language, so the browser picks the page.
const PICK_LANGUAGE = `location.replace((navigator.language||"").toLowerCase().startsWith("th")?"/th/":"/en/")`;

export default function EntryPage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: PICK_LANGUAGE }} />
      <LanguageDoor />
    </>
  );
}
