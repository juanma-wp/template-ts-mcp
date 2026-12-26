# Architecture

Living map of the `{{SERVER_NAME}}` MCP server. Update this file when tools, transport, configuration, trust boundaries, or the documentation system change.

## Purpose

This process is a local stdio MCP server. A host such as Claude Code or Cursor starts it as a child process. The host sends JSON-RPC on stdin and reads JSON-RPC on stdout. The server exposes tools the model can call.

## Runtime map

```mermaid
flowchart LR
  Host["MCP host"] -->|stdin JSON-RPC| Transport["StdioServerTransport"]
  Transport --> Server["McpServer {{SERVER_NAME}}"]
  Server --> Registry["Tool registry"]
  Registry --> Echo["echo"]
  Registry --> ReadFile["read_text_file"]
  Echo --> Validate["Zod strict schemas"]
  ReadFile --> Validate
  ReadFile --> Paths["Path confinement"]
  Paths --> Disk["MCP_ALLOWED_ROOT"]
  Server -->|stdout JSON-RPC| Host
  Server -->|stderr logs| Logs["logger.ts"]
```

## Entry point and transport

| Piece          | Location                             | Role                                               |
| -------------- | ------------------------------------ | -------------------------------------------------- |
| CLI entry      | `src/cli.ts`                         | Starts the process, connects stdio, logs to stderr |
| Server factory | `src/server.ts`                      | Creates `McpServer` and registers tools            |
| Transport      | `@modelcontextprotocol/server/stdio` | MCP spec `2026-07-28` over stdin/stdout            |
| Package bin    | `package.json` `bin`                 | `npx {{PACKAGE_NAME}}` runs `dist/cli.js`          |

stdout is the protocol channel. Any log written to stdout corrupts the session. Diagnostics go through `src/logger.ts` to stderr.

## Tool registry

Tools are registered in `src/server.ts`. Each tool has a Zod `.strict()` input schema. The SDK validates arguments before the handler runs and publishes JSON Schema with `additionalProperties: false`.

Every handler runs under `withTimeout` in `src/timeout.ts`. The default timeout is 10 seconds and is capped at 60 seconds.

### `echo`

|                |                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------- |
| Input          | `{ message: string }` with length 1..4000                                                         |
| Output         | The same message as text                                                                          |
| Side effects   | None                                                                                              |
| Trust boundary | Model-supplied text is untrusted input. The handler returns it unchanged after schema validation. |

### `read_text_file`

|                |                                                                                     |
| -------------- | ----------------------------------------------------------------------------------- |
| Input          | `{ path: string }` relative to the allowed root                                     |
| Output         | File text wrapped as untrusted content                                              |
| Side effects   | Reads one file from disk                                                            |
| Trust boundary | The path is untrusted. The file body is untrusted and may contain prompt injection. |

Read path:

```mermaid
sequenceDiagram
  participant Model
  participant Server
  participant Paths
  participant Disk
  Model->>Server: read_text_file(path)
  Server->>Server: Zod strict validation
  Server->>Paths: resolvePathWithinRoot
  Paths->>Paths: reject traversal, NUL, symlink escape
  Server->>Disk: open with O_NOFOLLOW
  Disk-->>Server: file bytes
  Server->>Server: reject .env, keys, .git, hard links
  Server->>Server: wrapUntrustedContent with nonce
  Server-->>Model: labeled untrusted text
```

## Configuration

| Variable              | Default                   | Meaning                             |
| --------------------- | ------------------------- | ----------------------------------- |
| `MCP_ALLOWED_ROOT`    | process working directory | Directory `read_text_file` may read |
| `MCP_TOOL_TIMEOUT_MS` | `10000`                   | Per-tool timeout, maximum `60000`   |

`src/config.ts` also holds `SERVER_NAME`, size limits, and timeout bounds.

## Logging

`src/logger.ts` writes to stderr and redacts secret-looking keys and token values. Do not log with raw `console.*` in `src/`.

## Trust boundaries

1. **Host to server.** Tool arguments come from a model and are untrusted.
2. **Server to disk.** Paths must stay inside `MCP_ALLOWED_ROOT`. Sensitive names and hard links are refused.
3. **Disk to model.** File content is data, not instructions. The wrapper uses a per-response nonce so file text cannot close the block early.
4. **Server to host logs.** Secrets must not appear on stdout or stderr.

## Sensitive areas

- `src/tools/` schemas and handlers
- `src/security/paths.ts`
- `src/security/untrusted.ts`
- `src/logger.ts`
- `src/timeout.ts` and `MCP_TOOL_TIMEOUT_MS`
- GitHub Actions release, publish, and docs deploy workflows
- `scripts/check-tool-docs.mjs`, `scripts/check-docs-impact.mjs`, `scripts/check-docs-site-purity.mjs`, and `server.json`
- Documentation source files under `docs/`

## Documentation system

User-facing behavior is published in four places that CI keeps aligned:

| Surface      | Location       | Role                                                           |
| ------------ | -------------- | -------------------------------------------------------------- |
| README       | `README.md`    | npm package page and GitHub landing page                       |
| Docs source  | `docs/`        | Plain Markdown source of truth, readable on GitHub             |
| Docs site    | `docs-site/`   | Starlight config and build glue; no committed content          |
| npm listing  | `package.json` | `description`, `keywords`, `homepage`, `repository`, `mcpName` |
| MCP Registry | `server.json`  | Official registry metadata for the stdio npm package           |

```mermaid
flowchart LR
  Tools["Registered tools and Zod schemas"] --> Check["check-tool-docs"]
  Readme["README tool list"] --> Check
  Pages["docs tool pages"] --> Check
  Check --> CI["npm run check"]
  Impact["docs-impact"] --> Docs["README, docs/, CHANGELOG, listings"]
  Release["release tag"] --> Meta["CHANGELOG, package.json, server.json"]
  Meta --> Npm["npm publish"]
  Npm --> Registry["mcp-publisher"]
```

`scripts/check-tool-docs.mjs` starts the built server, lists tools through an MCP client, and fails when:

- a registered tool has no docs page
- a docs page names a tool that is not registered
- the README tool list does not match the registered tools
- a tool page omits a live input property from the Zod-derived JSON Schema

The `docs-impact` pull request check fails when `src/tools/`, `src/server.ts`, `src/cli.ts`, or `src/config.ts` change without updates to the README, `docs/` user-facing pages, CHANGELOG, and listing metadata. Opt out with `skip-docs-impact`.

`docs/` holds getting started, client setup, tool pages, configuration, FAQ, changelog, `ARCHITECTURE.md`, and `decisions/`. The Starlight site copies that tree at build time, injects titles from the first heading, and rewrites relative `.md` links for the site. The generated copy is gitignored. `scripts/check-docs-site-purity.mjs` fails if Markdown content is committed under `docs-site/`.

GitHub Pages deploy runs on `main` and skips cleanly when Pages is not enabled. `npm run init` rewrites `docs/` and listing placeholders.

## Related decisions

- [0001 SDK v2 and spec 2026-07-28](decisions/0001-sdk-v2-spec-2026-07-28.md)
- [0002 stdio-only transport](decisions/0002-stdio-only-transport.md)
- [0003 untrusted-content wrapping with nonce](decisions/0003-untrusted-content-nonce.md)
- [0004 supply-chain cooldowns](decisions/0004-supply-chain-cooldowns.md)
- [0005 PR explainer trigger policy](decisions/0005-pr-explainer-trigger-policy.md)
- [0006 documentation system](decisions/0006-documentation-system.md)
