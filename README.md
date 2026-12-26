# {{PACKAGE_NAME}}

{{DESCRIPTION}}

This repository is a GitHub template for a stdio [Model Context Protocol](https://modelcontextprotocol.io/) server written in TypeScript, published to npm, and maintained mostly by AI coding agents. It ships a working sample server, real linting, tests, and a security baseline that any GitHub user or organization can adopt.

The sample server uses the official MCP TypeScript SDK v2: [`@modelcontextprotocol/server`](https://www.npmjs.com/package/@modelcontextprotocol/server) `^2.6.0`, implementing MCP spec `2026-07-28`. Integration tests use [`@modelcontextprotocol/client`](https://www.npmjs.com/package/@modelcontextprotocol/client). The stdio-only server does not pull the v1 HTTP stack.

## Use this template from any GitHub account

1. On GitHub, open this repository and choose **Use this template** → **Create a new repository**. Any user or organization can do this. Do not fork unless you want the fork relationship.
2. Mark the new repository as needed, then clone it.
3. Install dependencies and initialize project identity:

```bash
npm install
npm run init
```

`npm run init` asks for:

- npm package name
- MCP server name
- description
- GitHub `owner/repo`
- author

It rewrites placeholders and template defaults, then deletes itself. Non-interactive use:

```bash
npm run init -- \
  --package-name @example/my-mcp-server \
  --server-name my-mcp-server \
  --description "Example MCP server" \
  --owner example \
  --repo my-mcp-server \
  --author "Example Author"
```

The bin name defaults to the unscoped package name. Override it with `--bin-name`.

4. Run the quality gate:

```bash
npm run check
```

5. Optional: protect `main` after the first CI run has published check names:

```bash
bin/protect-branch {{OWNER}}/{{REPO}}
```

If you maintain the template itself, enable **Template repository** in GitHub Settings so others can use **Use this template**.

## What the sample server does

The server speaks MCP over stdio. stdout is reserved for JSON-RPC; logs go to stderr.

<!-- tool-list:start -->

| Tool             | Purpose                                                                                                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `echo`           | Returns a validated message. Useful as a connectivity check.                                                                                                              |
| `read_text_file` | Reads a UTF-8 file under `MCP_ALLOWED_ROOT` (default: process cwd). Paths are confined to that root, including symlink checks. File content is wrapped as untrusted data. |

<!-- tool-list:end -->

Full tool reference, including inputs, outputs, errors, and security notes, lives in [docs/tools/](docs/tools/).

```bash
npm run build
npx {{PACKAGE_NAME}}
# or, after a global/local install:
{{BIN_NAME}}
```

Environment variables:

| Variable | Default | Meaning |
| --- | --- |
| `MCP_ALLOWED_ROOT` | `process.cwd()` | Directory `read_text_file` may read |
| `MCP_TOOL_TIMEOUT_MS` | `10000` | Per-tool timeout |

## Register the server in Claude Code or Cursor

Publish the package first, or point the client at a local build.

Claude Code (project `.mcp.json`):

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

Cursor (project `.cursor/mcp.json` or user `~/.cursor/mcp.json`):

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

For a local checkout during development:

```json
{
  "mcpServers": {
    "{{SERVER_NAME}}": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/repo/dist/cli.js"]
    }
  }
}
```

## Quality checks

| Check                          | What it does                                                                                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `typecheck`                    | Strict TypeScript, including `noUncheckedIndexedAccess`                                                                                                        |
| `lint`                         | ESLint with typescript-eslint, plus Prettier                                                                                                                   |
| `test`                         | Vitest unit tests for each tool (valid and invalid input) and a stdio integration test that spawns the built server                                            |
| `check`                        | typecheck + lint + test                                                                                                                                        |
| `build`                        | Compile `src/` to `dist/` for npm and `npx`                                                                                                                    |
| Semgrep                        | Static security scan (`p/default`)                                                                                                                             |
| gitleaks                       | Secret scan of git history using the MIT CLI (no org license)                                                                                                  |
| `npm audit --audit-level=high` | Fails on high or critical dependency advisories                                                                                                                |
| husky + lint-staged            | Pre-commit format and lint of staged files                                                                                                                     |
| `docs`                         | Fails a PR that changes tools, transport, or config without updating `docs/ARCHITECTURE.md` or adding an ADR. Opt out with the `skip-architecture-docs` label. |
| `docs-impact`                  | Fails a PR that changes tools, transport, or config without updating the README, `docs/`, CHANGELOG, and listing metadata. Opt out with `skip-docs-impact`.    |
| `docs-site`                    | Builds the Astro Starlight docs site from `docs/` and fails if content is committed under `docs-site/`.                                                        |
| `pr-explainer`                 | Posts one English walkthrough for same-repo PRs. Fork PRs need a maintainer to add `explain-pr`. Dependabot and a missing secret skip cleanly.                 |

CI job names are stable so they can be required on `main`: `check (22)`, `check (24)`, `check (26)`, `build`, `semgrep`, `gitleaks`, `audit`, `docs`, `docs-impact`, `docs-site`.

## Documentation

User-facing docs live in four places and must stay aligned when tools, configuration, or transport change:

| Surface             | Location                                                                      | Audience                                  |
| ------------------- | ----------------------------------------------------------------------------- | ----------------------------------------- |
| npm / GitHub README | [README.md](README.md)                                                        | Package consumers                         |
| Docs source         | [docs/](docs/)                                                                | GitHub readers and the docs site          |
| Docs site           | [docs-site/](docs-site/)                                                      | Starlight build of `docs/`; no local copy |
| npm listing         | `package.json` `description`, `keywords`, `homepage`, `repository`, `mcpName` | npm and MCP Registry ownership checks     |
| MCP Registry        | [server.json](server.json)                                                    | Registry clients                          |

`docs/` is the single source of truth. It holds getting started, client setup, one page per tool, configuration, FAQ, changelog, [ARCHITECTURE.md](docs/ARCHITECTURE.md), and [decisions](docs/decisions/). `docs-site/` contains only Starlight config and build glue. The site copies `docs/` at build time.

`npm run check` fails if a registered tool has no `docs/tools/` page, a docs page names a missing tool, the README tool list drifts, or a tool page omits a live Zod input property. It also fails if Markdown content is committed under `docs-site/`.

Read the Markdown in [docs/](docs/) on GitHub, or preview the generated site:

```bash
npm --prefix docs-site install
npm run docs:dev
```

GitHub Pages deploys from `main` when Pages is enabled for the repository. If Pages is not enabled, the deploy workflow skips cleanly. After `npm run init`, enable **Settings → Pages → GitHub Actions**.

## Code understanding

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the server map, tool trust boundaries, and diagrams. Record significant choices in [docs/decisions/](docs/decisions/).

The `docs` check fails, rather than warns, when a PR changes tools, transport, or config without updating that map or adding an ADR. A warning is easy to ignore, and the owner needs those files to stay current. Apply the `skip-architecture-docs` label only when a human agrees the docs are unaffected.

### PR explainer setup

1. Create a repository secret named `PR_EXPLAINER_API_KEY` with an OpenAI-compatible API key.
2. Optional: set repository variables `PR_EXPLAINER_BASE_URL` (default `https://api.openai.com/v1`) and `PR_EXPLAINER_MODEL` (default `gpt-4.1-mini`).
3. Same-repo pull requests are explained automatically on open, synchronize, and reopen.
4. Fork pull requests are explained only when a maintainer with write, maintain, or admin permission adds the `explain-pr` label. That path uses `pull_request_target` on `labeled` and checks out the base commit only.
5. Dependabot pull requests are skipped.
6. If the secret is missing, or the trusted base commit does not yet contain `scripts/pr-explainer.mjs`, the job exits 0.

This policy exists because each explanation spends API credit, and a fork or bot could otherwise trigger unbounded cost. The diff is untrusted input and can contain prompt injection, so the workflow checks out the base commit only, reads the diff through the GitHub API, never installs or executes pull request head code, and tells the model to ignore instructions inside the diff. The posted comment repeats that the diff was treated as untrusted. The workflow uses `contents: read` and `pull-requests: write` only. It updates one comment marked `<!-- pr-explainer -->`. See [ADR 0005](docs/decisions/0005-pr-explainer-trigger-policy.md).

`.github/workflows/reusable-check.yml` is a `workflow_call` workflow other repositories can reuse.

## Agent workflow

1. Write or update a short spec for the change.
2. Create a branch.
3. Implement the change and run `npm run check`.
4. Open a pull request using the checklist.
5. Wait for CI.
6. Address automated review comments.
7. Get human approval.
8. Merge, then tag `vX.Y.Z` to run the release workflow.

See [AGENTS.md](AGENTS.md) for commands, conventions, definition of done, and forbidden actions.

## Security

Follow the MCP security baseline in [AGENTS.md](AGENTS.md):

- [MCP Security Best Practices](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices)
- [OWASP MCP Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/MCP_Security_Cheat_Sheet.html)

Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## Release

Push a tag that matches `package.json`:

```bash
git tag v0.1.0
git push origin v0.1.0
```

The release workflow checks that the tag is on `main` and matches `package.json`, validates the matching `CHANGELOG.md` section, `package.json` listing metadata, and `server.json` versions, then builds, tests, audits, and publishes with `npm publish --provenance` when `NPM_TOKEN` is set or npm trusted publishing (OIDC) is configured. If neither credential is available, publish is skipped. A publish error fails the job.

After a successful npm publish, the workflow publishes `server.json` to the official MCP Registry with a pinned, Sigstore-verified `mcp-publisher`. Registry publish is gated on credentials: set repository variable `MCP_REGISTRY_PUBLISH=true` to use GitHub OIDC, or set secret `MCP_GITHUB_TOKEN` for PAT login. If neither is present, or npm publish was skipped, registry publish skips cleanly.

Trusted publishing needs npm `>=11.5.1`, `id-token: write`, and a trusted publisher whose workflow filename is `release.yml`. `package.json` requires npm `>=11.10.0` so `.npmrc` `min-release-age=7` is enforced. Node 22 ships npm 10, so upgrade npm before installing (`npm install -g npm@11`). CI installs npm 11 on every Node version. Dependabot cooldown does not depend on the local npm version.

## License

MIT
