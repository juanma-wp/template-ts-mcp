import { describe, expect, it } from 'vitest';
import { collectToolDocErrors, listRegisteredTools } from '../../scripts/check-tool-docs.mjs';

describe('tool docs against the built server', () => {
  it('lists the sample tools and matches docs pages and the README', async () => {
    const tools = await listRegisteredTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual(['echo', 'read_text_file']);

    const echo = tools.find((tool) => tool.name === 'echo');
    expect(echo?.inputSchema).toMatchObject({
      properties: { message: { type: 'string' } },
      additionalProperties: false,
    });

    const errors = await collectToolDocErrors({ tools });
    expect(errors).toEqual([]);
  });
});
