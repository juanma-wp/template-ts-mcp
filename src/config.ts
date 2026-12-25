/** MCP server name advertised to clients. Replaced by `npm run init`. */
export const SERVER_NAME = '{{SERVER_NAME}}';

/** Default timeout applied to every tool handler. */
export const DEFAULT_TOOL_TIMEOUT_MS = 10_000;

/** Upper bound for `MCP_TOOL_TIMEOUT_MS`. */
export const MAX_TOOL_TIMEOUT_MS = 60_000;

/** Maximum characters accepted by the echo tool. */
export const MAX_ECHO_MESSAGE_LENGTH = 4_000;

/** Maximum bytes read by the sample filesystem tool. */
export const MAX_READ_BYTES = 64 * 1024;

/**
 * Directory the sample filesystem tool may read from.
 * Defaults to the process working directory. Never widen this to `/` or a home directory.
 */
export function getAllowedRoot(): string {
  const configured = process.env.MCP_ALLOWED_ROOT?.trim();
  return configured && configured.length > 0 ? configured : process.cwd();
}

export function getToolTimeoutMs(): number {
  const raw = process.env.MCP_TOOL_TIMEOUT_MS?.trim();
  if (!raw) {
    return DEFAULT_TOOL_TIMEOUT_MS;
  }

  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_TOOL_TIMEOUT_MS;
  }

  return Math.min(parsed, MAX_TOOL_TIMEOUT_MS);
}
