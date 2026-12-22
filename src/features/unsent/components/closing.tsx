import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { useUnsent } from "../model/unsent.store";
import { QuietLinks } from "./quiet-links";

interface Props {
  lang: Lang;
  dict: Dictionary;
  /** Leaves a quiet moment before the words, unless the wait was skipped. */
  unhurried: boolean;
}

export function Closing({ lang, dict, unhurried }: Props) {
  const closingIndex = useUnsent((state) => state.closingIndex);
  const { writeAnother } = useUnsent.getState();
  const { messages, another } = dict.closing;

  return (
    <div className="letter" data-unhurried={unhurried || undefined}>
      <div className="closing">
        <h2 data-arrive tabIndex={-1} className="closing-words">
          {messages[(closingIndex - 1 + messages.length) % messages.length]}
        </h2>
        <button type="button" className="button-soft" onClick={writeAnother}>
          {another}
        </button>
      </div>
      <div className="foot">
        <QuietLinks lang={lang} text={dict.links} />
      </div>
    </div>
  );
}
