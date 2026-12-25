# ADR 0003: Wrap untrusted tool output with a per-response nonce

- Status: accepted
- Date: 2026-12-25

## Context

File and third-party content returned to a model can contain prompt injection. A fixed delimiter can be closed by the file itself, so later text looks like instructions.

## Decision

`wrapUntrustedContent` labels tool output as data and includes a random nonce in the begin and end markers.

## Consequences

- File text cannot terminate the wrapper by repeating a static marker.
- The wrapper is still a hint to the model, not an authorization control. Path checks and least privilege remain mandatory.
- Callers must keep using the helper for untrusted output.

## Alternatives considered

- Return raw file text. Rejected because it mixes data and instructions.
- Use a fixed delimiter. Rejected because file content can close it.
