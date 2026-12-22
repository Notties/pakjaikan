export interface Dictionary {
  meta: { title: string; description: string; privacyTitle: string };
  languageLabel: string;
  welcome: {
    heading: string;
    description: string;
    begin: string;
    note: string;
    privacyLink: string;
    supportLink: string;
  };
  writing: {
    heading: string;
    salutation: string;
    recipientLabel: string;
    recipientPlaceholder: string;
    contentLabel: string;
    contentPlaceholder: string;
    back: string;
    next: string;
    /** `{n}` is replaced with the number of characters left. */
    remaining: string;
    full: string;
  };
  discard: { heading: string; body: string; stay: string; confirm: string };
  review: {
    heading: string;
    body: string;
    release: string;
    keepWriting: string;
  };
  releasing: { status: string; skip: string };
  closure: { messages: string[]; another: string; home: string };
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
