export interface Dictionary {
  /** What the site is called. */
  name: string;
  meta: { title: string; description: string; privacyTitle: string };
  /** Names the button that turns the scratch of the pencil on and off. */
  sound: string;
  letter: {
    heading: string;
    label: string;
    /** The empty page asks one of these at a time. */
    invitations: string[];
    /** On the button, which is held to let go. */
    release: string;
    holding: string;
    /** On the same button after a tap or a key, which asks first. */
    confirm: string;
    warning: string;
    /** Stands where the button will be, until there is something to let go. */
    kept: string;
    keepWriting: string;
    /** `{n}` is replaced with the number of characters left. */
    remaining: string;
    full: string;
  };
  releasing: { status: string; skip: string };
  closing: { messages: string[]; another: string };
  links: { privacy: string };
  privacy: {
    heading: string;
    sections: { heading: string; body: string[] }[];
    back: string;
  };
  support: {
    heading: string;
    body: string;
    /** Beside the number to call. */
    hotline: string;
    dangerBefore: string;
    dangerAfter: string;
    elsewhereBefore: string;
    elsewhereAfter: string;
  };
  /** Puts away a sheet that covers the letter. */
  closeSheet: string;
}
