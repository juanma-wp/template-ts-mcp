export function toolDocSlug(toolName: string): string;
export function extractReadmeTools(readme: string): string[];
export function extractSchemaProperties(schema: unknown): string[];
export function parseToolFrontmatter(markdown: string): Record<string, string>;
export function compareNameSets(label: string, expected: string[], actual: string[]): string[];
export function changelogHeadings(markdown: string): string[];
export function listRegisteredTools(
  root?: string,
): Promise<Array<{ name: string; description: string; inputSchema: unknown }>>;
export function collectToolDocErrors(options?: {
  root?: string;
  tools?: Array<{ name: string; description: string; inputSchema: unknown }>;
  pages?: Array<{ file: string; slug: string; tool: string; markdown: string }>;
}): Promise<string[]>;
