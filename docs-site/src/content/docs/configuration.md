---
title: Configuration
description: 'Environment variables and runtime limits for {{SERVER_NAME}}.'
---

The server reads configuration from environment variables. Hosts should set these in the MCP server `env` block.

| Variable              | Default                   | Meaning                                                                                                     |
| --------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `MCP_ALLOWED_ROOT`    | process working directory | Directory `read_text_file` may read. Paths outside this root are rejected.                                  |
| `MCP_TOOL_TIMEOUT_MS` | `10000`                   | Per-tool timeout in milliseconds. Values above `60000` are capped. Invalid values fall back to the default. |

`src/config.ts` also holds `SERVER_NAME`, size limits, and timeout bounds. Change those only with tests and a docs update.

## Least privilege

- Keep `MCP_ALLOWED_ROOT` as narrow as the task needs.
- Do not set the allowed root to `/` or a home directory.
- The server does not make network calls.
- stdout is reserved for JSON-RPC. Diagnostics go to stderr.
