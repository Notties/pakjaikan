export interface Dictionary {
  meta: { title: string; description: string; privacyTitle: string };
  languageLabel: string;
  letter: {
    heading: string;
    label: string;
    /** Written on the empty sheet as a short letter to the visitor. */
    guide: string[];
    release: string;
    warning: string;
    confirm: string;
    keepWriting: string;
    /** `{n}` is replaced with the number of characters left. */
    remaining: string;
    full: string;
  };
  releasing: { status: string; skip: string };
  closing: { messages: string[]; another: string };
  links: { privacy: string; support: string };
  privacy: {
    heading: string;
    sections: { heading: string; body: string[] }[];
    support: {
      heading: string;
      body: string;
      callBefore: string;
      callAfter: string;
      elsewhereBefore: string;
      elsewhereAfter: string;
    };
    back: string;
  };
}
