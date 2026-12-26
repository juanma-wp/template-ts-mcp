# ADR 0006: Keep user-facing docs, listings, and tool schemas in lockstep

- Status: accepted
- Date: 2026-12-26

## Context

This repository is a template maintained mostly by AI coding agents. New tools and config changes are easy to land without updating the npm README, the public docs site, or production listings. Users then see stale package pages and registry metadata.

The WordPress and Chrome templates have the same problem for plugin and marketplace listings. For this MCP server the production listings are npm package metadata and the official MCP Registry `server.json`.

Documentation also has to stay readable on GitHub as plain Markdown. A second copy under the site tree would drift.

## Decision

- Keep `docs/` as the single source of truth for documentation content: getting started, client setup, one page per tool, configuration, FAQ, changelog, `ARCHITECTURE.md`, and `decisions/`.
- Publish that tree with Astro Starlight in `docs-site/`. Starlight is the default because it is a documentation theme on Astro and deploys as a static GitHub Pages site.
- Keep `docs-site/` limited to site config, theme, and build glue. Copy `docs/` into the Starlight content directory at build time. Do not commit that copy.
- Write source pages as plain Markdown without required frontmatter. The build derives the site title from the first heading. Relative `.md` links must work on GitHub; the build rewrites them for the site.
- Show `ARCHITECTURE.md` and ADRs on the site under Contributing / Internals.
- Generate the published changelog page from `CHANGELOG.md` at site build time. `docs/changelog.md` links to that file for GitHub readers.
- Check tool docs against the live stdio server: registered tool names, descriptions, and JSON Schema properties derived from the Zod input schemas. Fail CI when a tool or schema drifts from the README or `docs/` pages.
- Fail CI when Markdown content is committed under `docs-site/`.
- Fail the `docs-impact` pull request check when tools, transport, or config change without README, `docs/` pages, CHANGELOG, and listing metadata updates. Opt out only with the `skip-docs-impact` label, matching `skip-architecture-docs`.
- Rewrite `docs/` and listing placeholders in `npm run init`.
- On release tags, validate CHANGELOG, `package.json` listing fields, and `server.json` versions before publish. Publish to the MCP Registry with pinned `mcp-publisher` after npm publish, gated on `MCP_REGISTRY_PUBLISH=true` or `MCP_GITHUB_TOKEN`. Skip cleanly when those credentials are absent.
- Deploy the docs site to GitHub Pages from `main` with least-privilege permissions and SHA-pinned actions. Skip cleanly when Pages is not enabled.

## Consequences

- Agents cannot merge a tool change that leaves the README, `docs/`, or listings behind, unless a human applies the opt-out label.
- GitHub readers and the docs site share one Markdown tree.
- The docs site has its own npm lockfile so Astro dependencies stay out of the published MCP package.
- Registry publish stays optional until a maintainer enables credentials.
- GitHub Pages stays optional until a maintainer enables Pages.

## Alternatives considered

- Hand-written docs with no CI check. Rejected because agents skip docs under time pressure.
- Keep a second Markdown tree under `docs-site/src/content/docs`. Rejected because the copies drift and GitHub readers would not see the site source.
- Generate tool pages entirely from Zod schemas. Rejected because security notes, error cases, and host setup need human-readable prose. The live schema still gates the required input fields.
- Use a generic static site generator without Starlight. Rejected because Starlight already provides docs navigation, search, and Markdown content collections.
- Publish to the MCP Registry on every tag with ambient GitHub OIDC. Rejected because registry publish should stay gated, matching the existing npm credential skip.
