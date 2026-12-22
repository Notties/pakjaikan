// Next.js 16.5 names prefetch files with "/" replaced by ".", but on Windows
// the path holds "\" instead, so `next build` writes nested folders that the
// browser never asks for. This moves them to the names it does ask for. On
// macOS and Linux there is nothing to move.
import { readdir, rename, rmdir } from "node:fs/promises";
import { join } from "node:path";

const out = join(import.meta.dir, "..", "out");

async function flatten(folder: string, prefix: string) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const from = join(folder, entry.name);
    const to = `${prefix}.${entry.name}`;
    if (entry.isDirectory()) await flatten(from, to);
    else await rename(from, to);
  }
  await rmdir(folder);
}

async function visit(folder: string) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const path = join(folder, entry.name);
    if (entry.name.startsWith("__next.")) await flatten(path, path);
    else await visit(path);
  }
}

await visit(out);
