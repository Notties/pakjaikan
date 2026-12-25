import type { Dictionary } from "./dictionary";

export const en: Dictionary = {
  name: "rest a while",
  meta: {
    home: {
      title: "Rest a While — Write a letter you won't send",
      description:
        "A quiet place to write an unsent letter, to someone you miss or about something on your mind, then let it go. Free, no account, and nothing is saved.",
    },
    privacy: {
      title: "Privacy — Rest a While",
      description:
        "What happens to a letter you write on Rest a While. It isn't sent or saved, and it's gone when you close the page.",
    },
    imageAlt: "Two friends on a bench beside a tree, with a cat on the grass, drawn in pencil",
  },
  doorstep: "Come sit a while",
  letter: {
    heading: "Write a letter you won't send, then let it go",
    label: "Your letter",
    invitations: [
      "How was your day?",
      "Has it been a long day?",
      "Is something on your mind?",
      "Where would you like to start?",
      "Is there something you've kept to yourself?",
      "Is there someone you're missing?",
      "You can just rest here for a bit.",
    ],
    release: "Hold to let go",
    holding: "Keep holding",
    confirm: "Press again to let go",
    warning: "Once it's gone, it can't come back.",
    asides: [
      "It's fine to just complain.",
      "You don't have to start at the beginning.",
      "Not ready to write? Just sit for a while.",
    ],
    keepWriting: "Keep writing",
    remaining: "{n} characters left",
    full: "The page is full. You can still edit it or let it go.",
  },
  releasing: {
    status: "Letting it go",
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
  more: {
    label: "Sound, language, about and privacy",
    sound: { turnOn: "Turn sound on", turnOff: "Turn sound off" },
    language: "Language",
    about: "About",
    privacy: "Privacy",
  },
  about: {
    heading: "What this site is for",
    body: [
      "Rest a While is a place to write what's on your mind, especially the things you don't know who to tell.",
      "When you're done, let it go and the words disappear. This site doesn't send them to anyone or keep them.",
      "I made it because I wanted us to have a quiet place to stop by and rest.",
    ],
    quote: "Flowers don't bloom every day.\nNeither do we.",
    newTab: "opens in a new tab",
  },
  privacy: {
    heading: "What happens to your letter",
    sections: [
      {
        heading: "While you write",
        body: [
          "This site does not intentionally save or transmit your letter. Your writing is held temporarily in this browser while you use the page.",
          "There is no account, no database, no analytics and no AI reading along. The site does not use cookies or browser storage.",
        ],
      },
      {
        heading: "When it's gone",
        body: [
          "Letting a letter go, refreshing or closing the page all remove it from this site. We have no copy to give back.",
        ],
      },
      {
        heading: "What we can't promise",
        body: [
          "Your browser, its extensions, your keyboard and your device work outside our control, and some of them may keep or process what you type. The company hosting this site may also log ordinary visits, such as an IP address, but not your letter.",
        ],
      },
    ],
    back: "Back to the page",
  },
  support: {
    heading: "If you'd like someone to listen",
    body: "This is a place to write. It isn't treatment, and nobody is reading on the other side. At the Mental Health Hotline in Thailand, someone will pick up.",
    hotline: "Free to call\n24 hours a day",
    dangerBefore: "If a life is in danger in Thailand, call ",
    dangerAfter: ".",
    elsewhereBefore: "Anywhere else, you can look for a helpline near you at ",
    elsewhereAfter: ".",
  },
  closePopup: "Back to your letter",
  nobody: {
    heading: "Nobody's here.\nJust the cat.",
    why: "We couldn't find that page.\nThe link may be old, or mistyped.",
    back: "Go back and rest a while",
  },
};
