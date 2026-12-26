---
title: Client setup
description: 'Register {{SERVER_NAME}} in Claude Code, Cursor, and other MCP hosts.'
---

Publish the package first, or point the client at a local build. Every example uses stdio.

## Claude Code

Project `.mcp.json`:

```json
{
  "mcpServers": {
    "{{SERVER_NAME}}": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "{{PACKAGE_NAME}}"],
      "env": {
        "MCP_ALLOWED_ROOT": "/absolute/path/to/allowed/directory"
      }
    }
  }
}
```

Or:

```bash
claude mcp add {{SERVER_NAME}} -- npx -y {{PACKAGE_NAME}}
```

## Cursor

Project `.cursor/mcp.json` or user `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "{{SERVER_NAME}}": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "{{PACKAGE_NAME}}"],
      "env": {
        "MCP_ALLOWED_ROOT": "/absolute/path/to/allowed/directory"
      }
    }
  }
}
```

## Other MCP hosts

Any host that can spawn a stdio server can run:

```json
{
  "mcpServers": {
    "{{SERVER_NAME}}": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "{{PACKAGE_NAME}}"],
      "env": {
        "MCP_ALLOWED_ROOT": "/absolute/path/to/allowed/directory"
      }
    }
  }
}
```

Consult the host documentation for the exact config file path. Keep `command` and `args` pointing at the published bin or at `node /absolute/path/to/repo/dist/cli.js`.

## Local development

```json
{
  "mcpServers": {
    "{{SERVER_NAME}}": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/repo/dist/cli.js"],
      "env": {
        "MCP_ALLOWED_ROOT": "/absolute/path/to/allowed/directory"
      }
    }
  }
}
```
