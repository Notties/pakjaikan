import type { Dictionary } from "./dictionary";

export const en: Dictionary = {
  meta: {
    title: "Unsent — Words we never said",
    description:
      "A quiet place to write a letter you won't send, then let it go. No account, and nothing is saved.",
    privacyTitle: "Privacy — Unsent",
  },
  languageLabel: "Language",
  windLabel: "Wind sound",
  letter: {
    heading: "Words we never said",
    label: "Your letter",
    invitations: [
      "What is still on your mind?",
      "To someone you no longer talk to",
      "Something you've never told anyone",
      "To yourself, a year ago",
      "The thank you you never said",
      "The apology you never made",
    ],
    here: "You can write it here",
    release: "Hold to let go",
    holding: "Keep holding",
    confirm: "Press again to let go",
    warning: "Once it's gone, it can't come back.",
    kept: "We don't send or save this. Close the page and it's gone.",
    keepWriting: "Keep writing",
    remaining: "{n} characters left",
    full: "The page is full. You can still edit it or let it go.",
  },
  releasing: {
    status: "Letting it go",
    skip: "Skip",
  },
  closing: {
    messages: [
      "Some things can rest here.",
      "Not everything needs an answer.",
      "Take your time.",
      "Whatever you feel right now is yours to feel.",
    ],
    another: "Write another letter",
  },
  links: {
    privacy: "Privacy",
    support: "Need to talk to someone?",
  },
  privacy: {
    heading: "What happens to your letter",
    sections: [
      {
        heading: "While you write",
        body: [
          "Unsent does not intentionally save or transmit your letter. Your writing is held temporarily in this browser while you use the page.",
          "There is no account, no database, no analytics and no AI reading along. Unsent does not use cookies or browser storage.",
        ],
      },
      {
        heading: "When it's gone",
        body: [
          "Letting a letter go, refreshing or closing the page all remove it from Unsent. We have no copy to give back.",
        ],
      },
      {
        heading: "What we can't promise",
        body: [
          "Your browser, its extensions, your keyboard and your device work outside our control, and some of them may keep or process what you type. The company hosting this site may also log ordinary visits, such as an IP address, but not your letter.",
        ],
      },
    ],
    support: {
      heading: "If you need someone right now",
      body: "Unsent is a place to write. It isn't treatment, and nobody is reading on the other side.",
      callBefore: "In Thailand, call the Mental Health Hotline on ",
      callAfter: ". It's free and open 24 hours. If a life is in danger, call 1669.",
      elsewhereBefore: "Anywhere else, you can look for a helpline near you at ",
      elsewhereAfter: ".",
    },
    back: "Back to Unsent",
  },
};
