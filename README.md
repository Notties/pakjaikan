# พักใจกัน / Rest a While

A quiet place to write a letter you won't send, then let it go. Thai and English.
It was called Unsent at first and นั่งพักก่อน / Sit a While after that, and the folder and the code still say so.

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
| `bun run build` | Builds the site |
| `bun run start` | Serves the build on http://localhost:3000 |
| `bun run test` | Unit tests for the letter's state |
| `bun run test:e2e` | Browser tests against the build, so build first. |
| `bun run lint`, `bun run typecheck` | Static checks |

Use `bun run test`, not `bun test`: the bare command also picks up the Playwright files.

Next.js runs on Node here, not on Bun's runtime, because of an open refresh bug on Windows
([vercel/next.js#89530](https://github.com/vercel/next.js/issues/89530)).

## How it is put together

- `src/features/unsent/model` holds the Zustand store. Every action names the stage it may run from.
- `src/features/unsent/components` holds the page and its three states: `letter`, `release-screen`, `closing`.
- `src/features/unsent/effects` holds the picture of the letter and the drawn scene.
- `src/components/about-text` is the privacy and support text. The three dots at the bottom lead to it: privacy
  opens in a popup over the letter, and both are on
  a page of its own for direct links and for browsers without JavaScript.
- `src/i18n` holds all copy. Both languages share one type, so a missing string fails the build.
- `src/app/[lang]` is every page. `/` is a redirect in `next.config.ts` to `/th` or `/en`, by the language of the browser.
- `src/lib/site` knows the address of the site and every page on it. See Search below.

### The scene

`effects/scene` draws on one canvas behind the page. `pencil` has the lines and the grain of the paper, `friends` and
`cat` who is there, `garden` the tree, the lamp and the flowers, `leaves` the leaf that falls now and then, `birds`
the release, and `meadow` the flowers that come with it. `scene` runs the clock: 20 to 30 drawings a second at rest, more only while something moves. The layout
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
once each time the site is loaded, because nothing is remembered. Nothing can be written or pressed until it is over,
because the owner asked for that, and there is no skip button for the same reason. If the scripts never come, the page
shows itself after fifteen seconds. Turning the phone or changing the window ends it. It does not play with reduced motion, or without room for the bench.

### The pencil

`effects/writing-pencil` stands in for the caret. A text field cannot say where its own words are, so `letter-picture`
lays out a hidden copy, measures it and removes it before the browser paints. New letters are covered with white and
uncovered from left to right as the pencil passes. In the middle of a letter the pencil would hide the line below, so a
thin line stands there instead. With reduced motion, or without a canvas, the browser's own caret stays.

### Sound

`effects/sound` has wind, birds by day, crickets by night, and soft chords far behind them. It also answers:
soft lead draws each letter, a hand slides over the paper for spaces and new lines, a rubber takes letters away, notes
climb while the button is held, and wings pass as the words leave. `lead` makes many of each stroke and never repeats one
heard lately. It is told only that something was written, not what. `samples` makes wind, echo and crickets too, all in a worker so the
drawing never waits, and `parts` adds the notes. All of it comes from
tones and noise, so nothing is downloaded, and `soundscape` plays it. Sound is on by default, but most
browsers keep a page silent until someone touches it, so it fades in with the first touch or key. A choice above the three dots turns it off, and
nothing remembers that: the next visit starts with sound again.

### A long letter

A short letter sits in the middle and grows both ways. When it outgrows its space it is written a little smaller and
scrolls, and older lines fade towards the top. They come back when someone scrolls up.

### Staying smooth

- `src/lib/fonts` lists the fonts the first screen needs, and `document-head` asks for them along with the page. After
  the opening, `effects/warm-up` gets the other fonts, the light of the lamp and the sound ready while nothing is happening.
- Flower heads, small lights, leaves and the grain of the paper are drawn once and used again and again.
- The picture of the words is only as large as the words. It is read one frame after the letter has gone.

### Letting go

Holding the button for 2.6 seconds lets the letter go. Flowers open along the ground meanwhile and their petals rise
past the words; by night some of them are small lights. Lifting early closes them again. After a tap or a key they open
as the letter leaves.

When a letter is released, `letter-picture` draws the words that are on screen onto a canvas, and the text is
cleared from state in the same step. The scene receives that picture, never the text. It reads where there is ink,
turns it into dust and birds, and wipes the picture once the last word has come loose, after about two seconds. Without
the scene, or with reduced motion, the picture fades where it is and is dropped.

## Privacy

- The letter lives in memory only. Nothing is written to storage, cookies, URLs or logs.
- Every page is built ahead. There is no API route, server action or form, so nothing on the server can receive a letter.
- A Content Security Policy stops the page from contacting any other site.
- Spellcheck, autocomplete and autocorrect are off on the letter.

Limits: browsers, extensions, keyboards and operating systems are outside the site's control, and memory is
released rather than securely erased. The privacy page says so too. Keep those words accurate.

## Deploying

The site is meant for Vercel, which needs no settings beyond the repository. Canonical links, the sitemap and share
pictures use the production domain from `VERCEL_PROJECT_PRODUCTION_URL`, so keep "Enable access to System Environment
Variables" on in the project. Set `NEXT_PUBLIC_SITE_URL`, such as `https://example.com`, to choose another domain. It
is read when the site is built, so build again after a change. `.env.example` lists every setting; copy it to
`.env.local` to use one on your own computer.

## Search

- `src/lib/site` writes the title, description, canonical link, language links and share picture of each page, from the
  words in `src/i18n`. Add a page to `PATHS` there and the sitemap has it too.
- `src/app/sitemap.ts`, `src/app/robots.ts` and `src/app/llms.txt` answer at the root of the site.
- `src/components/site-facts` is the structured data.
- `public/og-th.jpg` and `og-en.jpg` are the share pictures, 1200 by 630. They are pictures of the real scene, so draw
  them again when the look changes.

## Fonts

Mali and Anuphan, both under the SIL Open Font License. The licences are in `src/fonts`.
