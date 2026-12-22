import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { useUnsent } from "../model/unsent.store";
import { QuietLinks } from "./quiet-links";

export function Closing({ lang, dict }: { lang: Lang; dict: Dictionary }) {
  const closingIndex = useUnsent((state) => state.closingIndex);
  const { writeAnother } = useUnsent.getState();
  const { messages, another } = dict.closing;

  return (
    <div className="letter">
      <div className="closing">
        <h2 data-arrive tabIndex={-1} className="closing-words">
          {messages[(closingIndex - 1 + messages.length) % messages.length]}
        </h2>
        <button type="button" className="button-quiet" onClick={writeAnother}>
          {another}
        </button>
      </div>
      <div className="bar">
        <QuietLinks lang={lang} text={dict.links} />
      </div>
    </div>
  );
}
