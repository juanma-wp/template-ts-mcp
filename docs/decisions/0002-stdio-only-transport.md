# ADR 0002: Serve MCP over stdio only

- Status: accepted
- Date: 2026-12-25

## Context

Local coding-agent hosts start MCP servers as child processes. An HTTP listener would add authentication, origin checks, and network exposure that this template does not need.

## Decision

The sample server uses stdio only. `src/cli.ts` connects `StdioServerTransport`. stdout is reserved for JSON-RPC.

## Consequences

- Hosts launch the server with a command and arguments.
- Adding HTTP requires a reviewed design, authentication, and an architecture update.
- Logs must stay on stderr.

## Alternatives considered

- Streamable HTTP. Rejected for the default template because a local stdio server does not need a listening port.
