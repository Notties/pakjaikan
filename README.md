# นั่งพักก่อน / Sit a While

A quiet place to write a letter you won't send, then let it go. Thai and English.
It was called Unsent at first, and the folder and the code still say so.

It is one page with two friends and a cat on a bench, drawn in pencil. By day it is white paper with a tree and soft
sun. At night, by the clock of the device, it is dark blue, a street lamp stands where the tree was, and the cat is
asleep. An empty letter is open when you arrive, with a small pencil waiting beside it that writes along with you. The friends lean closer while you write. Hold
the button to colour it in, and the words turn into birds and fly away. A tap or the keyboard works too, and asks once
first.

## Run it

Needs [Bun](https://bun.sh) for packages and scripts, and Node.js 20.9 or newer to run Next.js.

```sh
bun install
bun run dev        # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `bun run build` | Builds the static site into `out/` |
| `bun run preview` | Serves `out/` on http://127.0.0.1:4173 |
| `bun run test` | Unit tests for the letter's state |
| `bun run test:e2e` | Browser tests against `out/`, so build first. |
| `bun run lint`, `bun run typecheck` | Static checks |

Use `bun run test`, not `bun test`: the bare command also picks up the Playwright files.

Next.js runs on Node here, not on Bun's runtime, because of an open refresh bug on Windows
([vercel/next.js#89530](https://github.com/vercel/next.js/issues/89530)).

## How it is put together

- `src/features/unsent/model` holds the Zustand store. Every action names the stage it may run from.
- `src/features/unsent/components` holds the page and its three states: `letter`, `release-screen`, `closing`.
- `src/features/unsent/effects` holds the picture of the letter and the drawn scene.
- `src/components/about-text` is the privacy and support text. Privacy opens in a sheet over the letter, and both are on a page
  of its own for direct links and for browsers without JavaScript.
- `src/i18n` holds all copy. Both languages share one type, so a missing string fails the build.
- `src/app/(entry)` is `/`, which sends people to `/th/` or `/en/`. `src/app/[lang]` is everything else.

### The scene

`effects/scene` draws on one canvas behind the page. `pencil` has the lines and the grain of the paper, `friends` and
`cat` who is there, `garden` the tree, the lamp and the flowers, `leaves` the leaf that falls now and then, and `birds`
the release. `scene` runs the clock: 20 to 30 drawings a second at rest, more only while something moves. The layout
decides where the bench goes, and leaves it out when a phone's keyboard needs the room. The tree fades when words reach
it. With reduced motion the scene is drawn once and stays still.

Touch the cat, a friend or the empty paper and something small happens. `visitors` and `doodles` draw it.

### Day and night

`effects/sky` looks at the clock of the device, never at where someone is. The lamp is lit from 18:30 to 05:30. A
script in the head sets `data-night` before the first paint, `night-watch` keeps it right, and `globals.css` has the
colours. By day the sun moves from left to right: `daylight` is its glow, on two tiny canvases that the browser
stretches, and `shadow` lays the outline of everything on the ground. `night` has the lamplight and the stars.

### The opening

`effects/scene/opening` starts close to the cat, steps back, and lets birds become the name. `use-opening` plays it
once each time the site is loaded, because nothing is remembered. The letter can be written all along: the first word
ends the opening, and a press anywhere hurries it. It does not play with reduced motion, or without room for the bench.

### The pencil

`effects/writing-pencil` stands in for the caret. A text field cannot say where its own words are, so `letter-picture`
lays out a hidden copy, measures it and removes it before the browser paints. New letters are covered with white and
uncovered from left to right as the pencil passes. In the middle of a letter the pencil would hide the line below, so a
thin line stands there instead. With reduced motion, or without a canvas, the browser's own caret stays.

`effects/pencil-sound` makes the scratch of the pencil from noise. It is off until someone presses the speaker, and
nothing remembers that they did.

### A long letter

A short letter sits in the middle and grows both ways. When it outgrows its space it is written a little smaller and
scrolls, and older lines fade towards the top. They come back when someone scrolls up.

### Letting go

When a letter is released, `letter-picture` draws the words that are on screen onto a canvas, and the text is
cleared from state in the same step. The scene receives that picture, never the text. It reads where there is ink,
turns it into dust and birds, and wipes the picture once the last word has come loose, after about two seconds. Without
the scene, or with reduced motion, the picture fades where it is and is dropped.

## Privacy

- The letter lives in memory only. Nothing is written to storage, cookies, URLs or logs.
- The site is static files, so there is no server code to receive a letter.
- A Content Security Policy stops the page from contacting any other site.
- Spellcheck, autocomplete and autocorrect are off on the letter.

Limits: browsers, extensions, keyboards and operating systems are outside the site's control, and memory is
released rather than securely erased. The privacy page says so too. Keep those words accurate.

## Deploying

Upload `out/` to any static host. Set `NEXT_PUBLIC_SITE_URL` when building so share previews have full URLs.

## Fonts

Mali and Anuphan, both under the SIL Open Font License. The licences are in `src/fonts`.
