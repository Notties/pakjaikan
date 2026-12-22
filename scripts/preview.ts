// Serves the static export in out/ the way a plain static host would.
import { join, normalize } from "node:path";

const root = join(import.meta.dir, "..", "out");
const port = Number(process.env.PORT ?? 4173);

Bun.serve({
  port,
  hostname: "127.0.0.1",
  async fetch(request) {
    const { pathname } = new URL(request.url);
    const path = normalize(decodeURIComponent(pathname));
    const file = Bun.file(join(root, path, path.endsWith("\\") || path.endsWith("/") ? "index.html" : ""));
    if (await file.exists()) return new Response(file);
    return new Response(Bun.file(join(root, "404.html")), { status: 404 });
  },
});

console.log(`Preview on http://127.0.0.1:${port}`);
