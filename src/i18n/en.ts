import type { Dictionary } from "./dictionary";

export const en: Dictionary = {
  meta: {
    title: "Unsent — Words we never said",
    description:
      "A quiet place to write a letter you won't send, then let it go. No account, and nothing is saved.",
    privacyTitle: "Privacy — Unsent",
  },
  languageLabel: "Language",
  welcome: {
    heading: "Words we never said",
    description: "A quiet place for the things left unsaid.",
    begin: "Begin writing",
    note: "No account. Letters aren't saved, so closing this page loses what you've written.",
    privacyLink: "Privacy",
    supportLink: "Need to talk to someone?",
  },
  writing: {
    heading: "Write your letter",
    salutation: "Dear",
    recipientLabel: "Who is it for? (optional)",
    recipientPlaceholder: "someone",
    contentLabel: "Your letter",
    contentPlaceholder: "Say it the way you'd really say it.",
    back: "Back",
    next: "Read it over",
    remaining: "{n} characters left",
    full: "This page is full. You can still edit it or read it over.",
  },
  discard: {
    heading: "Leave this letter?",
    body: "What you've written will be cleared. It can't be brought back.",
    stay: "Keep writing",
    confirm: "Clear and leave",
  },
  review: {
    heading: "Let this one go?",
    body: "Once you do, the letter is cleared from this page and can't be brought back.",
    release: "Let it go",
    keepWriting: "Keep writing",
  },
  releasing: {
    status: "Letting it go",
    skip: "Skip",
  },
  closure: {
    messages: [
      "Some things can rest here.",
      "Not everything needs an answer.",
      "Take your time.",
      "Whatever you feel right now is yours to feel.",
    ],
    another: "Write another letter",
    home: "Return home",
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
          "Letting a letter go, choosing to clear it, refreshing or closing the page all remove it from Unsent. We have no copy to give back.",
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
