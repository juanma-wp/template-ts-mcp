---
title: Tool reference
description: 'Tools registered by the {{SERVER_NAME}} MCP server.'
sidebar:
  order: 0
  label: Overview
---

Each registered tool has its own page with inputs, outputs, errors, and security notes. CI fails if a tool is added or its Zod schema changes without a matching page, or if a page names a tool the server does not register.

| Tool                                   | Purpose                                                     |
| -------------------------------------- | ----------------------------------------------------------- |
| [`echo`](../echo/)                     | Return a validated message. Useful as a connectivity check. |
| [`read_text_file`](../read-text-file/) | Read a UTF-8 file under `MCP_ALLOWED_ROOT`.                 |

Input schemas are Zod `.strict()` objects. Unknown properties are rejected.
