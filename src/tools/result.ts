export interface ToolTextResult {
  [key: string]: unknown;
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

export function textResult(text: string): ToolTextResult {
  return { content: [{ type: 'text', text }] };
}

export function errorResult(text: string): ToolTextResult {
  return { content: [{ type: 'text', text }], isError: true };
}
