const SECRET_KEY_PATTERN =
  /(token|secret|password|passwd|authorization|api[_-]?key|credential|cookie)/i;

const SECRET_VALUE_PATTERN =
  /\b(Bearer\s+[A-Za-z0-9._\-+=/]+|ghp_[A-Za-z0-9]{20,}|npm_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,})\b/g;

function redactValue(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.replace(SECRET_VALUE_PATTERN, '[REDACTED]');
  }

  if (Array.isArray(value)) {
    return value.map((entry) => redactValue(entry));
  }

  if (typeof value === 'object' && value !== null) {
    const redacted: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value)) {
      redacted[key] = SECRET_KEY_PATTERN.test(key) ? '[REDACTED]' : redactValue(nested);
    }
    return redacted;
  }

  return value;
}

function write(level: string, message: string, details?: unknown): void {
  const payload =
    details === undefined
      ? `${level} ${message}`
      : `${level} ${message} ${JSON.stringify(redactValue(details))}`;
  // stdout is the MCP JSON-RPC channel. Diagnostics must go to stderr.
  console.error(payload);
}

export const logger = {
  info(message: string, details?: unknown): void {
    write('INFO', message, details);
  },
  warn(message: string, details?: unknown): void {
    write('WARN', message, details);
  },
  error(message: string, details?: unknown): void {
    write('ERROR', message, details);
  },
};
