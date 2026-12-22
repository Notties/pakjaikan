# Unsent

A quiet place to write a letter you won't send, then let it go. Thai and English.

It is one page of slow, white fog. An empty letter is open when you arrive. Words surface as you type them.
Hold the button and the fog gathers, then the words turn to ink and drift away. A tap or the keyboard works too,
and asks once first.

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
| `bun run test` | Unit tests for the letter's state and the light |
| `bun run test:e2e` | Browser tests against `out/`, so build first. The `fog` project needs a graphics card |
| `bun run lint`, `bun run typecheck` | Static checks |

Use `bun run test`, not `bun test`: the bare command also picks up the Playwright files.

Next.js runs on Node here, not on Bun's runtime, because of an open refresh bug on Windows
([vercel/next.js#89530](https://github.com/vercel/next.js/issues/89530)).

## How it is put together

- `src/features/unsent/model` holds the Zustand store. Every action names the stage it may run from.
- `src/features/unsent/components` holds the page and its three states: `letter`, `release-screen`, `closing`.
- `fog-backdrop` sits behind every page. There is one fog for the whole visit, so changing page never resets it.
- `src/features/unsent/effects` holds the fog, the picture of the letter, the light, the puffs and the wind.
- `src/i18n` holds all copy. Both languages share one type, so a missing string fails the build.
- `src/app/(entry)` is `/`, which sends people to `/th/` or `/en/`. `src/app/[lang]` is everything else.

### The fog

`effects/fog` is a small fluid simulation in WebGL. It breathes once every nine seconds, parts under a finger,
flows while someone writes and settles when they pause. Its colour follows the visitor's own clock.

Without a graphics card, or if the device cannot keep up, a still gradient takes its place. With reduced motion
the fog is drawn once and stays still.

### Letting go

When a letter is released, `letter-picture` draws the words that are on screen onto a canvas, and the text is
cleared from state in the same step. The fog receives that picture, never the text. It pours the words in as ink
after a third of a second and wipes the picture. Without the fog, the picture fades where it is and is dropped.

### The wind

`effects/wind` makes the sound from noise in the browser. Nothing is downloaded, and it is off until someone
turns it on.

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

Anuphan, under the SIL Open Font License. The licence is in `src/fonts`.
