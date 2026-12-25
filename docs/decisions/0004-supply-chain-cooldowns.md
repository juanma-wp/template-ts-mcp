# ADR 0004: Delay newly published dependency versions

- Status: accepted
- Date: 2026-12-25

## Context

Newly published npm packages and GitHub Actions can be malicious or unstable. The template is meant to be reused, so install and update cooldowns belong in the default configuration.

## Decision

- `.npmrc` sets `min-release-age=7`.
- `package.json` requires npm `>=11.10.0` so that setting is enforced.
- Dependabot sets `cooldown.default-days: 7` for npm and GitHub Actions.
- CI installs npm 11 on every Node version.
- GitHub Actions are pinned to commit SHAs. The Semgrep image is pinned by digest. The gitleaks tarball is checksum-verified.

## Consequences

- Fresh releases wait seven days before install or Dependabot updates, except where a human overrides the policy.
- Contributors on Node 22 must upgrade npm before `npm install`.
- Security fixes that are younger than seven days need an explicit exception.

## Alternatives considered

- No cooldown. Rejected because a template should not resolve brand-new packages by default.
- Document the cooldown without enforcing npm 11. Rejected because npm 10 ignores `min-release-age`.
