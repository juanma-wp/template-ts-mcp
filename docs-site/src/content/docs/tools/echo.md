---
title: echo
description: Return a validated message. Useful as a connectivity check.
tool: echo
---

Return the provided message. Useful as a connectivity check.

`echo` returns the provided message after schema validation. Hosts can call it to confirm the server is reachable.

## Inputs

| Name      | Type   | Required | Constraints                                    |
| --------- | ------ | -------- | ---------------------------------------------- |
| `message` | string | yes      | Length 1..4000. Extra properties are rejected. |

## Outputs

On success the tool returns a single text content item containing the same `message` string. `isError` is unset.

## Errors

| Condition                             | Result                                     |
| ------------------------------------- | ------------------------------------------ |
| Missing `message`                     | Tool error from schema validation          |
| Empty `message`                       | Tool error from schema validation          |
| `message` longer than 4000 characters | Tool error from schema validation          |
| Unknown properties                    | Tool error because the schema is strict    |
| Handler timeout                       | Tool error reporting that `echo` timed out |

## Security notes

- Model-supplied text is untrusted input. The handler returns it unchanged after validation.
- The tool has no filesystem or network side effects.
- Annotations: `readOnlyHint: true`, `destructiveHint: false`, `openWorldHint: false`.
