# พักใจกัน / Rest a While

A quiet place to write a letter you won't send, then let it go. Thai and English.
It was called Unsent at first and นั่งพักก่อน / Sit a While after that, and the folder and the code still say so.

It is one page with two friends on a bench and a cat beside them, drawn in pencil and seen from above at an angle. By
day it is white paper with a tree, and the cat wanders about, chases a butterfly and naps. At night, by the clock of the
device, it is dark blue, a street lamp stands where the tree was, and the cat is asleep. An empty letter is open when
you arrive, with a small pencil waiting beside it that writes along with you. She rests her head on his shoulder while
you write. Hold the button until water colour has spread behind it, and the words turn into birds and fly away. A tap or the keyboard works too, and asks once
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
| `bun run test` | Unit tests for the letter's state, the sound of the pencil and the cat |
| `bun run test:e2e` | Browser tests against the build, so build first. |
| `bun run lint`, `bun run typecheck` | Static checks |

Use `bun run test`, not `bun test`: the bare command also picks up the Playwright files.

Next.js runs on Node here, not on Bun's runtime, because of an open refresh bug on Windows
([vercel/next.js#89530](https://github.com/vercel/next.js/issues/89530)).

## How it is put together

- `src/features/unsent/model` holds the Zustand store. Every action names the stage it may run from.
- `src/features/unsent/components` holds the page and its three states: `letter`, `release-screen`, `closing`.
- `src/features/unsent/effects` holds the picture of the letter and the drawn scene.
- `src/components/about-text` is the privacy and support text. The three dots at the bottom lead to privacy, in a popup
  over the letter. Both are also on a page of their own, for direct links and for browsers without JavaScript. Beside it
  `about` says what the site is for, with a line from its maker on shading from `effects/pencil-shade`. The language
  unfolds in the box above the dots.
- `src/i18n` holds all copy. Both languages share one type, so a missing string fails the build.
- `src/app/[lang]` is every page. `/` is a redirect in `next.config.ts` to `/th` or `/en`, by the language of the browser.
- `src/lib/site` knows the address of the site and every page on it. See Search below.

### The scene

A small patch of ground seen from above at an angle, with two friends on a bench, a tree or a street lamp, flowers and
a cat. `effects/scene/scene` draws it on one canvas behind the page and runs the clock: about 30 drawings a second at
rest, all of them while something moves far. The layout decides where the bench goes, and leaves it out when a phone's
keyboard needs the room. The tree and the lamp step back when words reach them. With reduced motion the scene is drawn
once and stays still.

- `place` is the map: where things stand, what is in the way, and `at`, which turns a place into a point of the drawing.
- `life` is everyone in it: `cat`, `butterfly`, `guest` (a bird that visits), `pair`, `garden` and `wind`. They choose
  what to do next by chance, so no visit is like another. `cat.test` lets the cat live for an hour.
- `pictures` loads the drawings and draws them. `birds` is the release, `meadow` and `grass` what grows before it, and
  `doodles` what a touch on the empty paper leaves.

Touch the cat, the friends, the tree, the bird or the empty paper and something small happens.

### The drawings

They are made in `art/scene` and packed into the sheets in `effects/scene/pictures`, which the site serves itself.
`scene.glsl` has the shapes, the light and the pencil lines, and `drawings.json` lists every drawing with its pose.
To change one, with a real graphics card and Python with Pillow:

```sh
cd art/scene
node render.mjs    # draws everything into out/, which is not committed
python pack.py     # makes the sheets and frames.json
```

The page loads only what the hour needs, first what the opening shows and then the rest while it plays. By day that is
about 0.8 MB and then 1.2 MB, by night 0.3 MB and then 0.2 MB. The close pictures of the opening are let go after it.

### Day and night

`effects/sky` looks at the clock of the device, never at where someone is. The lamp is lit from 18:30 to 05:30. A
script in the head sets `data-night` before the first paint, `night-watch` keeps it right, and `globals.css` has the
colours. When it turns, the other drawings are loaded and one picture fades into the other. By night the cat sleeps, and
`night` has the lamplight, the stars and the fireflies.

### The opening

`effects/scene/opening` starts close to the cat, with a butterfly by day or a firefly by night on its nose. It sneezes,
the view steps back, and birds fly in and become the name. `use-opening` plays it once each time the site is loaded,
because nothing is remembered. Nothing can be written or pressed until it is over, because the owner asked for that, and
there is no skip button for the same reason. A line draws itself while the page loads. It waits up to six seconds for
its drawings, and without them the page just opens. If the scripts never come, the page shows itself after fifteen
seconds. Turning the phone or changing the window ends it. It does not play with reduced motion, or without room for the
bench.

The opening is heard too: `CUES` in it says when, and `sound/opening-sounds` what. Browsers keep a page silent until
someone touches it, on a first visit and usually after a refresh as well, and no code can change that. So once
everything has loaded, `components/doorstep` asks for one touch anywhere, and picture and sound start together. Where
the browser lets the page play by itself, nothing is asked.

### The pencil

`effects/writing-pencil` stands in for the caret. A text field cannot say where its own words are, so `letter-picture`
lays out a hidden copy, measures it and removes it before the browser paints. New letters are covered with white and
uncovered from left to right as the pencil passes. A thin line blinks where the next letter goes. In the middle of a
letter the pencil would hide the line below, so the line stands there alone. Selected words get a soft wash instead of
the browser's boxes. With reduced motion, or without a canvas, the browser's own caret stays.

### Sound

`effects/sound` has wind, birds by day, crickets by night, and soft chords far behind them. It also answers: soft lead
draws each letter, a hand slides over the paper for spaces and new lines, a rubber takes letters away, notes climb while
the button is held, and wings pass as the words leave. `lead` makes many of each stroke and never repeats one heard
lately. It is told only that something was written, not what. `samples` makes wind, echo and crickets too, all in a
worker so the drawing never waits, and `parts` adds the notes. All of it comes from tones and noise, so nothing is
downloaded, and `soundscape` plays it. Sound is on by default and starts with the opening. Without an opening it fades
in with the first touch or key. A choice above the three dots turns it off, and nothing remembers that: the next visit
starts with sound again.

### A long letter

A short letter sits in the middle and grows both ways. When it outgrows its space it is written a little smaller and
scrolls, and older lines fade towards the top. They come back when someone scrolls up.

### Staying smooth

- `src/lib/fonts` lists the fonts the first screen needs, and `document-head` asks for them along with the page. After
  the opening, `effects/warm-up` gets the other fonts and the sound ready while nothing is happening.
- Everything in the scene is a finished drawing that is only moved, faded and layered. Each sheet goes to the graphics
  card before anything on it is needed.
- The picture of the words is only as large as the words. It is read one frame after the letter has gone.

### Letting go

Holding the button for five seconds lets the letter go. `effects/water-colour` spreads a pale green and blue wash behind
it from under the finger. Meanwhile the grass spreads from the bench to the edges of the page: `scene/grass` lays pale
colour first and then tufts, `scene/meadow` opens flowers in it, and their petals rise past the words. By night some of
them are small lights. Tufts stay away from the button and its words. Lifting early draws it all back, and it leaves
with the letter. After a tap or a key it spreads as the letter leaves.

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
