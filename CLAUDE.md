@AGENTS.md

# นั่งพักก่อน / Sit a While

A small, private web experience for writing a letter and letting it go. See README.md for structure and commands.
It was called Unsent before; people see the new name, and the folder and the code keep the old one.

- Talk with the project owner in Thai. Write code, docs and commits in English.
- One page, ready to write on arrival. Do not add screens or steps back; the owner asked for fewer.
- The look is white paper with a small pencil drawing in pale green and blue: two friends and a cat, seen from behind, with one tree, a few flowers and soft light beside them. The owner chose these; add nothing else. Everything sits on one middle line and stays very sparse. Tinted backgrounds by day were tried and turned down.
- Light is soft and pale, with no edges and no drawn sun. It follows the clock of the device. From 18:30 to 05:30 the page is dark blue, a street lamp replaces the tree and the cat sleeps. Lines stay dark and clear at night.
- An opening plays once per load: a cat up close, then birds that become the name. Writing ends it at once. No skip buttons anywhere; the owner had them removed.
- Mali is the handwriting, for the letter and what can be pressed. Anuphan is for small print. Small text keeps 4.5:1 contrast.
- Holding the button is the one grand moment: flowers open all along the ground and petals rise past the words. The owner picked this over birds and wind. The page is sparse again afterwards.
- Motion is slow and never pops up. It stops with reduced motion and never delays writing.
- A small pencil stands in for the caret and writes along. The browser's own caret stays with reduced motion.
- Sound is nature with soft chords far behind it, birds by day and crickets by night, and it answers writing, holding and letting go. The owner picked it over piano and music box, and wants it on by default. Browsers allow it only from the first touch, so it fades in then. The speaker turns it off, and nothing remembers the choice.
- Do not widen the scope without asking. The words always leave as birds, and the flowers above are the only other effect of letting go.

## Privacy, not negotiable

- Letter text stays in the in-memory Zustand store. No `persist`, no `devtools`, no storage, cookies, URLs or logs.
- No backend, accounts, analytics or AI.
- Release clears the text at once. Effects receive a picture of the words, never text, and the picture is wiped once used.
- Never claim secure erasure or absolute privacy.

## Search

- The owner wants the site to be found. Every page has its own title, description, canonical and language links, and goes in the sitemap. Tests check this.
- Say things for search in the metadata, structured data and `llms.txt`. Do not add visible text for it without asking, and never hide keywords in the page.

## Working here

- Thai and English carry equal weight. Write each naturally instead of translating word for word.
- Closing words stay neutral. Never tell people they feel better.
- Bun installs packages and runs scripts. Next.js runs on Node. The site goes to Vercel as a normal build, not a static export.
- `@playwright/test` is pinned to match the browser installed on the owner's computer.
- Before finishing: `bun run lint`, `bun run typecheck`, `bun run test`, `bun run build`, `bun run test:e2e`.
