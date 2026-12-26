# ADR 0006: Keep user-facing docs, listings, and tool schemas in lockstep

- Status: accepted
- Date: 2026-12-26

## Context

This repository is a template maintained mostly by AI coding agents. New tools and config changes are easy to land without updating the npm README, the public docs site, or production listings. Users then see stale package pages and registry metadata.

The WordPress and Chrome templates have the same problem for plugin and marketplace listings. For this MCP server the production listings are npm package metadata and the official MCP Registry `server.json`.

## Decision

- Publish user docs with Astro Starlight in `docs-site/`. Starlight is the default because it is a documentation theme on Astro, deploys as a static GitHub Pages site, and keeps content in Markdown.
- Keep one Markdown reference page per registered tool, with inputs, outputs, errors, and security notes.
- Generate the docs changelog page from `CHANGELOG.md` at site build time.
- Check tool docs against the live stdio server: registered tool names, descriptions, and JSON Schema properties derived from the Zod input schemas. Fail CI when a tool or schema drifts from the README or docs pages.
- Fail the `docs-impact` pull request check when tools, transport, or config change without README, docs site, CHANGELOG, and listing metadata updates. Opt out only with the `skip-docs-impact` label, matching `skip-architecture-docs`.
- Rewrite docs-site and listing placeholders in `npm run init`.
- On release tags, validate CHANGELOG, `package.json` listing fields, and `server.json` versions before publish. Publish to the MCP Registry with pinned `mcp-publisher` after npm publish, gated on `MCP_REGISTRY_PUBLISH=true` or `MCP_GITHUB_TOKEN`. Skip cleanly when those credentials are absent.
- Deploy the docs site to GitHub Pages from `main` with least-privilege permissions and SHA-pinned actions. Skip cleanly when Pages is not enabled.

## Consequences

- Agents cannot merge a tool change that leaves the README, docs site, or listings behind, unless a human applies the opt-out label.
- The docs site has its own npm lockfile so Astro dependencies stay out of the published MCP package.
- Registry publish stays optional until a maintainer enables credentials.
- GitHub Pages stays optional until a maintainer enables Pages.

## Alternatives considered

- Hand-written docs with no CI check. Rejected because agents skip docs under time pressure.
- Generate tool pages entirely from Zod schemas. Rejected because security notes, error cases, and host setup need human-readable prose. The live schema still gates the required input fields.
- Use a generic static site generator without Starlight. Rejected because Starlight already provides docs navigation, search, and Markdown content collections.
- Publish to the MCP Registry on every tag with ambient GitHub OIDC. Rejected because registry publish should stay gated, matching the existing npm credential skip.
