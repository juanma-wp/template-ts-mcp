---
title: Getting started
description: 'Install, build, and run the {{SERVER_NAME}} MCP server.'
---

## Requirements

- Node.js 22 or newer
- npm 11.10.0 or newer
- An MCP host that can launch a stdio server

## Install from npm

After the package is published:

```bash
npx -y {{PACKAGE_NAME}}
```

The process speaks MCP on stdio. Do not write logs to stdout.

## Run from a local checkout

```bash
git clone {{REPOSITORY_URL}}.git
cd {{REPO}}
npm install
npm run init
npm run check
npm run build
node dist/cli.js
```

`npm run init` is a one-time identity step for repositories created from the template. It rewrites package, docs, and listing placeholders.

## Next steps

1. Point `MCP_ALLOWED_ROOT` at the directory `read_text_file` may read. See [Configuration](../configuration/).
2. Register the server in your host. See [Client setup](../clients/).
3. Call `echo` to confirm the host can reach the server.
