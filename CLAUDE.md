@AGENTS.md

# Unsent

A small, private web experience for writing a letter and letting it go. See README.md for structure and commands.

- Talk with the project owner in Thai. Write code, docs and commits in English.
- One page, ready to write on arrival. Do not add screens or steps back; the owner asked for fewer.
- The look is slow white fog with dark words in Anuphan. Small text must keep 4.5:1 contrast at every hour of `daylight`.
- Motion outside the fog canvas uses `transform`, `opacity` and short blurs, stops with reduced motion, and never delays writing.
- Sound is off until someone turns it on.
- Do not widen the scope without asking. Words dissolving into the fog is the only release effect.

## Privacy, not negotiable

- Letter text stays in the in-memory Zustand store. No `persist`, no `devtools`, no storage, cookies, URLs or logs.
- No backend, accounts, analytics or AI.
- Release clears the text at once. Effects receive positions or a picture of the words, never text, and the picture is wiped once used.
- Never claim secure erasure or absolute privacy.

## Working here

- Thai and English carry equal weight. Write each naturally instead of translating word for word.
- Closing words stay neutral. Never tell people they feel better.
- Bun installs packages and runs scripts. Next.js runs on Node.
- `@playwright/test` is pinned to match the browser installed on the owner's computer.
- Before finishing: `bun run lint`, `bun run typecheck`, `bun run test`, `bun run build`, `bun run test:e2e`.
