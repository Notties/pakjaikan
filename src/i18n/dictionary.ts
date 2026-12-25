export interface Dictionary {
  /** What the site is called. */
  name: string;
  /** For search results and shared links. */
  meta: {
    home: { title: string; description: string };
    privacy: { title: string; description: string };
    /** Describes the picture on a shared link. */
    imageAlt: string;
  };
  /** Names the button that turns the scratch of the pencil on and off. */
  /** Before the opening, where the browser wants a touch before it plays sound. */
  doorstep: string;
  letter: {
    /** Says what the page is for. Heard and searched, not seen. */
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
    /** One of these stands where the button will be, until there is something to let go. */
    asides: string[];
    keepWriting: string;
    /** `{n}` is replaced with the number of characters left. */
    remaining: string;
    full: string;
  };
  releasing: { status: string };
  closing: { messages: string[]; another: string };
  /** Behind the three dots. */
  more: {
    /** Read aloud for the dots, which have no words. */
    label: string;
    sound: { turnOn: string; turnOff: string };
    language: string;
    about: string;
    privacy: string;
  };
  /** What the site is for, and a line from the one who made it. */
  about: {
    heading: string;
    body: string[];
    quote: string;
    /** Read aloud after the link to GitHub. */
    newTab: string;
  };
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
  /** Puts away the popup over the letter. */
  closePopup: string;
  /** Where an address leads nowhere, and the bench is empty. */
  nobody: { heading: string; why: string; back: string };
}
