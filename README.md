<div align="center">

# rest a while

*A quiet place to write a letter you won't send, then let it go.*

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/night.jpg">
  <img src="docs/pictures/day.jpg" width="720" alt="Two friends on a bench with a cat beside them, drawn in pencil: under a tree by day, under a street lamp at night">
</picture>

</div>

Some things want to be said, and there is nobody to say them to. This is a page for those. Sit down, write whatever you
like, and let it go when you are ready.

There is no account, and the site doesn't send your words anywhere or keep them. It speaks English and Thai, where its
name is พักใจกัน (*pak jai kan*).

## A short visit

<table>
  <tr>
    <td width="25%" align="center" valign="top">
      <img src="docs/pictures/arrive.jpg" alt="A cat up close with a butterfly on its nose"><br>
      <b>Arrive</b><br>
      A cat, a butterfly, a&nbsp;very small sneeze.
    </td>
    <td width="25%" align="center" valign="top">
      <img src="docs/pictures/write.jpg" alt="A short letter above the bench, with a small pencil beside the last word"><br>
      <b>Write</b><br>
      A pencil writes along with you.
    </td>
    <td width="25%" align="center" valign="top">
      <img src="docs/pictures/hold.jpg" alt="Grass and flowers spreading over the page while the button is held"><br>
      <b>Hold</b><br>
      Five slow seconds, while a meadow grows.
    </td>
    <td width="25%" align="center" valign="top">
      <img src="docs/pictures/let-go.jpg" alt="The words flying away as blue birds"><br>
      <b>Let go</b><br>
      The words become birds.
    </td>
  </tr>
</table>

## Small things to notice

- **It keeps your hours.** By day there is a tree and white paper. From 18:30 to 05:30 the page is dark blue, a
  street lamp stands where the tree was, and the cat is asleep.
- **The cat does as it likes.** It wanders, sniffs the flowers, chases the butterfly and rolls onto its back. No two
  visits are the same.
- **She leans on his shoulder** while you write.
- **It can be heard.** Birds or crickets, soft chords far away, and lead on paper as you type. You can turn it off
  behind the three dots.
- **It can be still.** If your device asks for less motion, nothing moves and nothing keeps you waiting.

## What happens to a letter

- It lives in memory only. Nothing is written to storage, cookies, URLs or logs.
- Every page is built ahead. There is no API route, server action or form, so nothing on the server can receive a letter.
- A Content Security Policy stops the page from contacting any other site.
- Spellcheck, autocomplete and autocorrect are off while you write.

Some things are outside its control: browsers, extensions, keyboards and operating systems. Memory is released rather
than securely erased. The privacy page says so too.

It is a place to write, not treatment, and nobody is reading on the other side. The
[privacy page](src/app/%5Blang%5D/privacy/page.tsx) also says where to find someone who listens.

## Run it yourself

You need [Bun](https://bun.sh) for packages and scripts, and Node.js 20.9 or newer to run Next.js.

```sh
bun install
bun run dev        # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `bun run build` | Builds the site |
| `bun run start` | Serves the build on http://localhost:3000 |
| `bun run test` | Unit tests for the letter's state, the sound of the pencil and the cat |
| `bun run test:e2e` | Browser tests against the build, so build first |
| `bun run lint`, `bun run typecheck` | Static checks |

Use `bun run test`, not `bun test`: the bare command also picks up the Playwright files. Next.js runs on Node here, not
on Bun's runtime, because of an open refresh bug on Windows
([vercel/next.js#89530](https://github.com/vercel/next.js/issues/89530)).

## Look behind the page

It is made with Next.js, React, TypeScript, Tailwind CSS and Zustand. The drawings are rendered ahead and moved on one
canvas, and every sound is made in the browser from tones and noise.

[How it works](docs/how-it-works.md) goes through the scene, the drawings, the pencil, the sound and the search setup.
The site was called Unsent at first, and the code still says so.

## Deploying

The site is meant for Vercel, which needs no settings beyond the repository. Canonical links, the sitemap and share
pictures use the production domain from `VERCEL_PROJECT_PRODUCTION_URL`, so keep "Enable access to System Environment
Variables" on in the project. Set `NEXT_PUBLIC_SITE_URL`, such as `https://example.com`, to choose another domain. It
is read when the site is built, so build again after a change. `.env.example` lists every setting; copy it to
`.env.local` to use one on your own computer.

## Fonts

The handwriting is Mali and the small print is Anuphan, both under the SIL Open Font License. The licences are in
[`src/fonts`](src/fonts).
