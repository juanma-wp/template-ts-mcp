export function touches(files: string[], prefixes: string[]): boolean;
export function evaluateDocsImpact(input: { files: string[]; labels: string[] }): {
  ok: boolean;
  skipped: boolean;
  message: string;
};
