# Unsent

A quiet place to write a letter you won't send, then let it go. Thai and English.

It is one page under an evening sky. The letter unfolds as you arrive, and an empty sheet is open when you arrive, with a short letter of guidance on it that gives way
to yours. Press "Let it go", confirm on the same spot, and the sheet dissolves.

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
| `bun run test:e2e` | Browser tests against `out/`, so build first |
| `bun run lint`, `bun run typecheck` | Static checks |

Use `bun run test`, not `bun test`: the bare command also picks up the Playwright files.

Next.js runs on Node here, not on Bun's runtime, because of an open refresh bug on Windows
([vercel/next.js#89530](https://github.com/vercel/next.js/issues/89530)).

## How it is put together

- `src/features/unsent/model` holds the Zustand store. Every action names the stage it may run from.
- `src/features/unsent/components` holds the page and its three states: `letter`, `release-screen`, `closing`.
- `sky` sits behind every page. It gets darker with the length of the letter, and knows nothing else about it.
- `src/features/unsent/effects` measures the letter and draws the dissolve.
- `src/i18n` holds all copy. Both languages share one type, so a missing string fails the build.
- `src/app/(entry)` is `/`, which sends people to `/th/` or `/en/`. `src/app/[lang]` is everything else.

### The dissolve

When a letter is released, the page measures the sheet and the rectangle of each line showing on it, and the
text is cleared from state in the same step. A text field cannot report its own lines, so a hidden copy is laid
out, measured and removed before the browser paints. The canvas only ever receives the shapes. It draws marks
of the same length and crumbles them from the last line up, so the opening words go last. Most of the dust fades. A few sparks
gather into one star, which stays in the sky until the page is closed. With reduced motion, or if canvas is
unavailable, the sheet fades instead.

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

Charm for letters, Inter and Noto Sans Thai for the interface, under the SIL Open Font License. The licences
are in `src/fonts`.
