# Unsent

A quiet place to write a letter you won't send, then let it go. Thai and English.

It is one white page with two friends and a cat on a bench, drawn in pencil. An empty letter is open when you
arrive, and the friends lean closer while you write. Hold the button to colour it in, and the words blow away as dust
and leaves. A tap or the keyboard works too, and asks once first.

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
- `src/components/about-text` is the privacy and support text. It opens in a sheet over the letter, and is also a page
  of its own for direct links and for browsers without JavaScript.
- `src/i18n` holds all copy. Both languages share one type, so a missing string fails the build.
- `src/app/(entry)` is `/`, which sends people to `/th/` or `/en/`. `src/app/[lang]` is everything else.

### The scene

`effects/scene` draws on one canvas behind the page. `pencil` has the lines and the grain of the paper, `friends` the
two people and the cat, `leaves` the leaves and `scatter` the release. `scene` runs the clock: about 20 drawings a
second at rest, more only while something moves. The layout decides where the bench goes, and leaves it out when a
phone's keyboard needs the room. With reduced motion the scene is drawn once and stays still.

### A long letter

A short letter sits in the middle and grows both ways. When it outgrows its space it is written a little smaller and
scrolls, and older lines fade towards the top. They come back when someone scrolls up.

### Letting go

When a letter is released, `letter-picture` draws the words that are on screen onto a canvas, and the text is
cleared from state in the same step. The scene receives that picture, never the text. It reads where there is ink,
turns it into dust and leaves, and wipes the picture after about a second. Without the scene, or with reduced motion,
the picture fades where it is and is dropped.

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
