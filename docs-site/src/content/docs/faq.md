---
title: FAQ
description: 'Common questions about installing, registering, and operating {{SERVER_NAME}}.'
---

## Why does the server use stdio only?

Local MCP hosts start servers as child processes. stdio avoids an unauthenticated HTTP port. See the architecture notes in the repository.

## Why is `read_text_file` refusing a path?

The path must stay inside `MCP_ALLOWED_ROOT`. Traversal (`..`), NUL bytes, symlink escapes, `.env` files, private keys, `.git`, directories, hard links, and files larger than 64 KiB are rejected.

## Why is file content wrapped?

File text is untrusted and can contain prompt injection. The server wraps it as data with a per-response nonce so the model should treat it as content, not instructions.

## Where do logs go?

stderr, through `src/logger.ts`. stdout is the MCP protocol channel.

## How do I publish a release?

Bump `package.json`, `server.json`, and `CHANGELOG.md` to the same version, tag `vX.Y.Z`, and push the tag. The release workflow publishes to npm when credentials are available, then publishes `server.json` to the MCP Registry when registry credentials or GitHub OIDC publishing are enabled.

## Where is the production listing?

- npm: package metadata (`description`, `keywords`, `homepage`, `repository`) and this repository README
- MCP Registry: `server.json`
- Docs site: GitHub Pages, when Pages is enabled for the repository
