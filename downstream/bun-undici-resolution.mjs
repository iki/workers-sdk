import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

// Miniflare checks the Request constructor from its own Undici installation.
const project = createRequire(resolve("package.json"));
const wrangler = createRequire(realpathSync(project.resolve("wrangler/package.json")));
const miniflare = createRequire(realpathSync(wrangler.resolve("miniflare/package.json")));
const manifest = realpathSync(miniflare.resolve("undici/package.json"));
export const undici = miniflare(join(dirname(manifest), "index.js"));
const { Request } = miniflare("undici/lib/web/fetch/request.js");
if (undici.Request !== Request) throw new Error("Miniflare and Undici must share a Request constructor");

const shim = project("undici");
if (typeof shim !== "object" || shim === null) throw new Error("Unexpected Bun Undici shim");
Object.assign(shim, undici);
