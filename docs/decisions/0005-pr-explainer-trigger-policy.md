# ADR 0005: Gate pull request explanations by trust and cost

- Status: accepted
- Date: 2026-12-25

## Context

The optional PR explainer spends API credit and sends the pull request diff to a model. Same-repo branches are written by people who already have repository access. Fork pull requests and bot traffic can be opened by anyone, so automatic explanation would allow API cost abuse. The diff is also untrusted input and can contain prompt injection.

This policy is shared with the WordPress plugin and Chrome extension templates.

## Decision

- Explain same-repo pull requests automatically on `opened`, `synchronize`, and `reopened`.
- Explain fork pull requests only when a maintainer with write, maintain, or admin permission adds the `explain-pr` label. That path uses `pull_request_target` on `labeled` in `.github/workflows/pr-explainer-fork.yml`.
- Check out the resolved base commit SHA. Do not pass a `pull_request` expression to `actions/checkout` in the `pull_request_target` workflow.
- Skip Dependabot pull requests.
- Skip with a green job when `PR_EXPLAINER_API_KEY` is absent.
- Check out the base commit only. Read the diff through the GitHub API. Never install or execute pull request head code.
- Treat the title and diff as untrusted in the model prompt, and say so in the posted comment.
- Keep workflow permissions at `contents: read` and `pull-requests: write`.

## Consequences

- Maintainers control API spend on fork pull requests.
- A fork cannot make the privileged workflow run its own code.
- A missing secret does not fail CI.
- Readers of the walkthrough are told that the source diff was untrusted.

## Alternatives considered

- Explain every fork pull request automatically. Rejected because anyone could drain the API budget, and `pull_request` from forks does not receive the secret anyway.
- Use `pull_request_target` for every event and check out the head. Rejected because that would run untrusted code with base-branch secrets.
- Fail CI when the secret is missing. Rejected because the explainer is optional.
