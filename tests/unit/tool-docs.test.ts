import { describe, expect, it } from 'vitest';
import {
  changelogHeadings,
  collectToolDocErrors,
  compareNameSets,
  extractReadmeTools,
  extractSchemaProperties,
  parseToolFrontmatter,
  toolDocSlug,
} from '../../scripts/check-tool-docs.mjs';

describe('tool docs helpers', () => {
  it('reads the README tool table between markers', () => {
    const readme = `
<!-- tool-list:start -->
| Tool | Purpose |
| --- | --- |
| \`echo\` | ping |
| \`read_text_file\` | read |
<!-- tool-list:end -->
`;
    expect(extractReadmeTools(readme)).toEqual(['echo', 'read_text_file']);
  });

  it('fails when README markers are missing', () => {
    expect(() => extractReadmeTools('| `echo` | ping |')).toThrow(/tool-list:start/);
  });

  it('maps tool names to docs slugs and reads schema properties', () => {
    expect(toolDocSlug('read_text_file')).toBe('read-text-file');
    expect(extractSchemaProperties({ properties: { message: { type: 'string' } } })).toEqual([
      'message',
    ]);
    expect(parseToolFrontmatter('---\ntitle: echo\ntool: echo\n---\n')).toEqual({
      title: 'echo',
      tool: 'echo',
    });
  });

  it('reports missing and extra names', () => {
    expect(compareNameSets('README tool list', ['echo'], ['echo', 'ghost'])).toEqual([
      'README tool list mentions unknown tools: ghost',
    ]);
    expect(compareNameSets('Docs tool pages', ['echo', 'read_text_file'], ['echo'])).toEqual([
      'Docs tool pages is missing: read_text_file',
    ]);
  });

  it('reads changelog version headings', () => {
    expect(changelogHeadings('# Changelog\n\n## 0.1.0\n\n- Initial\n')).toEqual(['0.1.0']);
  });

  it('fails when a registered tool has no docs page', async () => {
    const errors = await collectToolDocErrors({
      tools: [
        {
          name: 'missing_tool',
          description: 'Does not exist in docs.',
          inputSchema: { properties: { id: { type: 'string' } }, additionalProperties: false },
        },
      ],
      pages: [],
    });

    expect(errors.some((error) => error.includes('missing_tool'))).toBe(true);
  });
});
