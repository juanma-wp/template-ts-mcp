## What and why

<!-- Explain the change for a reader who did not write the code. What problem does it solve? -->

## Suggested reading order

<!-- List the files a reviewer should open, in order. -->

1.
2.
3.

## Diagram

<!-- If a flow, tool, transport, or trust boundary changed, add or update a Mermaid diagram. Otherwise write "No flow change." -->

## Risks and what to review carefully

<!-- Call out security, data, permission, and compatibility risks. -->

## How to test manually

<!-- Exact commands or host steps a reviewer can run. -->

## Checklist

- [ ] Spec or issue is linked
- [ ] `npm run check` passes locally
- [ ] Tool changes include unit tests for valid and invalid input
- [ ] Stdio integration coverage still passes
- [ ] Security baseline in AGENTS.md is still satisfied
- [ ] `docs/ARCHITECTURE.md` is updated if tools, transport, config, or trust boundaries changed
- [ ] An ADR was added if this PR makes a significant technical decision
- [ ] No secrets, tokens, or credentials are logged or committed
- [ ] README / client registration snippets are updated if behavior changed
- [ ] CI is green
- [ ] Ready for human approval
