import assert from "node:assert/strict";
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";

test("the Bun shim preserves Miniflare's request dispatcher across separate Undici installs", async () => {
  assert.equal(process.versions.bun, "1.4.5");
  const project = createRequire(resolve("package.json"));
  const wrangler = createRequire(realpathSync(project.resolve("wrangler/package.json")));
  const miniflare = createRequire(realpathSync(wrangler.resolve("miniflare/package.json")));
  assert.equal(project("wrangler/package.json").version, "4.173.1");
  assert.equal(wrangler("miniflare/package.json").version, "5.20261208.1");
  assert.equal(project("undici/package.json").version, "8.14.1");
  assert.equal(miniflare("undici/package.json").version, "8.13.1");

  const direct = project(join(dirname(project.resolve("undici/package.json")), "index.js"));
  const transport = miniflare("undici/lib/web/fetch/request.js");
  const nativeFetch = globalThis.fetch;
  const { undici } = await import("./bun-undici-resolution.mjs");
  assert.equal(globalThis.fetch, nativeFetch);
  const dispatcher = new undici.MockAgent();
  dispatcher.disableNetConnect();
  try {
    const url = "http://127.0.0.1:0/dispatch";
    const other = new direct.Request(url, { dispatcher });
    assert.equal(other instanceof transport.Request, false);
    const request = new (project("undici").Request)(url, { dispatcher });
    assert.ok(request instanceof transport.Request);
    assert.equal(transport.getRequestDispatcher(request), dispatcher);
    dispatcher.get("http://127.0.0.1:0").intercept({ path: "/dispatch", method: "GET" }).reply(200, "dispatched");
    const response = await undici.fetch(request, { signal: AbortSignal.timeout(1000) });
    assert.equal(await response.text(), "dispatched");
    dispatcher.assertNoPendingInterceptors();
  } finally {
    await dispatcher.close();
  }
});
