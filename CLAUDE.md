@AGENTS.md

# พักใจกัน / Rest a While

A small, private web experience for writing a letter and letting it go. See README.md for commands and docs/how-it-works.md for structure. The README is in English, warm like the site, with pictures of the real page; take them again when the look changes.
It was called Unsent, then นั่งพักก่อน / Sit a While; the owner chose the new name. People see the new name, and the folder and the code keep the old one.

- Talk with the project owner in Thai. Write code, docs and commits in English.
- One page, ready to write as soon as the opening is over. Do not add screens or steps back; the owner asked for fewer.
- What can be pressed is at the bottom, within reach of a thumb: the button, and three dots with sound, language, about and privacy behind them. The languages unfold in the box itself. The dots open a small box right above them, not a drawer or a dialog over the page. Only about and the long privacy text open in the middle. About says in plain words what the site is for, with a line from its maker on coloured pencil shading; the owner turned down a gradient there, and a name under the line. Below it is a link to the owner's GitHub profile, in a new tab so the letter stays. The owner chose those words, so ask before changing them. The button after letting go is where the one before it was. The owner picked all of this.
- The look is white paper with a small pencil drawing in pale green and blue, isometric, seen from behind and above: two friends on a bench, a round tree to the left, a few flowers, a cat, a butterfly and a bird that visits. She has loose shoulder-length hair with a bow, sits straight at first and then leans on his shoulder. The owner chose these; add nothing else. The drawings are made in `art/scene`. Everything sits on one middle line and stays very sparse. Tinted backgrounds by day were tried and turned down.
- The cat is lively and never predictable: it wanders, chases the butterfly, sniffs flowers, sits, naps and rolls onto its back, anywhere on the grass. The owner asked for that.
- An address without a page shows the same place with an empty bench and only the cat, by day and by night, and one way back.
- Light is soft and pale, with no drawn sun. It follows the clock of the device. From 18:30 to 05:30 the page is dark blue, a street lamp stands exactly where the tree was and the cat sleeps. Lines stay clear at night.
- An opening plays once per load: a cat up close with a butterfly (a firefly by night) on its nose, a sneeze, the view stepping back, then birds that become the name. It has sounds of its own, each with what is seen. Nobody can write until it is over; the owner asked for that. While it loads a line draws itself, and where the browser silences the page, "มานั่งพักกัน" asks for one touch, so that picture and sound start together. It sits on water colour with rings going out, so people see that it can be pressed; the owner did not want "แตะเพื่อเริ่ม" or a line about the sound. No skip buttons anywhere; the owner had them removed.
- Mali is the handwriting, for the letter and what can be pressed. Anuphan is for small print. Small text keeps 4.5:1 contrast.
- The name is plain Mali, small. The owner saw a hand-lettered signature in the site and went back to this.
- The button has no box. Held, it fills with pale water colour from under the finger and its words change softly. The owner picked this over a pencil line, flowers, a ring and paw prints.
- Holding the button takes five seconds and is the one grand moment: green grass spreads from the bench over the whole page, flowers open in it and petals rise past the words. The owner asked for the five seconds and the grass, and picked the flowers over birds and wind. The page is sparse again afterwards.
- Motion is slow and never pops up. It stops with reduced motion, and only the opening keeps anyone from writing.
- A thin line blinks where the next letter goes, always, with a small pencil beside it that writes along. The owner found the pencil alone hard to use. Selected words get a soft wash of the same pale green and blue as the button. With reduced motion the browser's own caret stays, and its own selection in the same colour.
- Sound is nature with soft chords far behind it, birds by day and crickets by night, and it answers writing, holding and letting go. The owner picked it over piano and music box, and wants it on by default. Writing sounds like soft lead on paper, quieter than the birds and never the same twice in a row; the owner picked it over keyboards, typewriters, water drops and other pencils. Browsers allow sound only from the first touch, which is what the one before the opening is for. A choice above the three dots turns it off, and nothing remembers it.
- Do not widen the scope without asking. The words always leave as birds, and the grass and flowers above are the only other effect of letting go.

## Privacy, not negotiable

- Letter text stays in the in-memory Zustand store. No `persist`, no `devtools`, no storage, cookies, URLs or logs.
- No backend, accounts, analytics or AI.
- Release clears the text at once. Effects receive a picture of the words, never text, and the picture is wiped once used.
- Never claim secure erasure or absolute privacy.

## Search

- The owner wants the site to be found. Every page has its own title, description, canonical and language links, and goes in the sitemap. Tests check this.
- Say things for search in the metadata, structured data and `llms.txt`. Do not add visible text for it without asking, and never hide keywords in the page.

## Working here

- `/` opens in Thai for everyone; the owner asked for that. English is behind the three dots.
- Thai and English carry equal weight. Write each naturally instead of translating word for word.
- Closing words stay neutral. Never tell people they feel better.
- Bun installs packages and runs scripts. Next.js runs on Node. The site goes to Vercel as a normal build, not a static export.
- `@playwright/test` is pinned to match the browser installed on the owner's computer.
- Before finishing: `bun run lint`, `bun run typecheck`, `bun run test`, `bun run build`, `bun run test:e2e`.
