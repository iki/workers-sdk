# Resolve Undici for Miniflare on Bun

This adapter targets Bun 1.4.5 on Windows x64, Wrangler 4.173.1 and
Miniflare 5.20261208.1. The project installs Undici 8.14.1 directly.
Miniflare installs 8.13.1. Its [HTTP transport](https://github.com/cloudflare/workers-sdk/pull/17250)
checks a request against the constructor from its own Undici installation
before reading its dispatcher. A request from the other copy fails that
check and the transport selects a default dispatcher.

In a clean project with these exact versions, copy the two sibling files
from this directory into a fresh fixture directory under the project root.
Run the test from the project root.

```sh
bun test ./fixture/bun-undici-resolution.test.mjs
```

The test checks the separate constructors, dispatches through the installed
MockAgent with network access disabled and verifies that the loader preserves
global fetch. The loader only changes Bun's Undici shim in this process.
Use it in the local Worker tooling process only. The dispatcher-aware fetch
preload and the verified Wrangler guard remain separate requirements.

The earlier project-level resolver still applies to the historical mobile
fixture. Remove this version when native package resolution selects the
matching Undici and the unmodified Worker passes the dispatcher, HTTP,
direct dispatch, rejection and shutdown checks.
