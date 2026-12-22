export interface Dictionary {
  meta: { title: string; description: string; privacyTitle: string };
  languageLabel: string;
  windLabel: string;
  letter: {
    heading: string;
    label: string;
    /** The empty page asks one of these at a time. */
    invitations: string[];
    /** Follows every invitation. */
    here: string;
    /** On the button, which is held to let go. */
    release: string;
    holding: string;
    /** On the same button after a tap or a key, which asks first. */
    confirm: string;
    warning: string;
    kept: string;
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
