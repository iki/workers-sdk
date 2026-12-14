# Local Wrangler requests with a verified Bun fetch

This downstream patch targets the published Wrangler 4.173.1 package and its
source tag at commit `8ec5f3dd6ed1492198b961ce5ebe51b269fecb86`. It changes
the local HTTP proxy and test-harness dispatch checks. The preload exercises a
network-disabled Undici MockAgent before registering the exact fetch function
that handled the request. Replacing that function invalidates the registration.
The HTTP proxy records its bindings when the harness starts. Direct dispatch
checks the current fetch on each request.

## Reproduce the package check

Use a project containing Bun 1.4.5, Wrangler 4.173.1, Miniflare
5.20261208.1 and Undici 8.14.1. Select
`downstream/wrangler-4.173.1.patch` for exactly `wrangler@4.173.1` with
the project's package manager. Generate its lock, then perform a frozen install
with dependency lifecycle scripts disabled. The patch SHA-256 is
`f38a2fd327e4f50f3d9154730ec7dffac01bb5ce0f72ef089ca672c48a32f31d`.

The registration preload imports two independent prerequisites as siblings.
From a checkout of this fork branch, materialize their original files from
the immutable published commits. Run the following commands in a fresh checkout to stage those two dependencies.

```sh
git fetch --depth=1 --no-tags https://github.com/iki/workers-sdk.git 39133c31176399c286f5bf1853ecc42a99d13d7b
git restore --source=39133c31176399c286f5bf1853ecc42a99d13d7b --worktree -- downstream/bun-undici-resolution.mjs
git fetch --depth=1 --no-tags https://github.com/iki/workers-sdk.git 943d97d3b5d148d2ab9f88a2cc3f0bea21df18a4
git restore --source=943d97d3b5d148d2ab9f88a2cc3f0bea21df18a4 --worktree -- downstream/bun-dispatcher-fetch.mjs
```

Run the published-package fixture from the installed project's root. It tests a
real local Worker over HTTP and direct dispatch, rejects a replaced fetch and an
unregistered wrapper, and closes each harness. Run the independent source
predicate test in the fork checkout with Node 26.15.0.

```sh
bun test --timeout 120000 /path/to/workers-sdk/downstream/wrangler-local.test.mjs
node --test downstream/verified-bun-fetch.test.mjs
```

For local development, run the package entry under Bun in the same project.
Keep the preload scoped to that tooling process.

```sh
bun --preload /path/to/workers-sdk/downstream/verified-bun-fetch.mjs node_modules/wrangler/wrangler-dist/cli.js dev
```

## Verification on December 14, 2026

On Windows x64 with Bun 1.4.5, separate pristine and patched frozen Aube 2.11.3
installations selected Wrangler 4.173.1, Miniflare 5.20261208.1 and
Undici 8.14.1 at the project root. The preload selected Miniflare’s own Undici 8.13.1.

After [the transport update](https://github.com/cloudflare/workers-sdk/pull/17250),
Miniflare checks its own Undici Request constructor to recover the dispatcher.
With the earlier resolver, the guarded package timed out on the local HTTP
request in three runs. The [versioned resolver](https://github.com/iki/workers-sdk/blob/39133c31176399c286f5bf1853ecc42a99d13d7b/downstream/MINIFLARE-UNDICI.md)
uses Miniflare’s installed copy. Its test verified constructor identity,
preservation of the dispatcher and a network-disabled mock request.

With both prerequisite adapters active, the pristine package returned HTTP
503 where the Worker harness expected 200. The versioned patch returned 200,
and both direct dispatch routes returned the worker body. Replacing the
registered fetch caused direct dispatch to reject. A harness started with a
replaced or unregistered fetch returned 503 and rejected both direct routes.
The harnesses closed, and the installed Pool and dispatcher controls passed.
The package diff reversed to the exact original CLI bytes. The independent
source predicate test passed under Node 26.15.0.

Upstream's full build and test suites and a consuming application's D1
lifecycle remain unverified.

Upstream tracks the Bun runtime behavior in
[Workers SDK #16644](https://github.com/cloudflare/workers-sdk/issues/16644)
and [Bun #39247](https://github.com/oven-sh/bun/issues/39247).
The [maintainer review](https://github.com/cloudflare/workers-sdk/pull/15846#pullrequestreview-5573853511)
documents the upstream support policy. Native Bun and real Worker/D1 startup,
request, reconfiguration, and disposal still require independent acceptance
before the two prerequisite adapters can be retired.
