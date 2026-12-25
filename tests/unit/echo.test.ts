import { describe, expect, it } from 'vitest';
import { echoInputSchema, handleEcho } from '../../src/tools/echo.js';

describe('echo tool', () => {
  it('returns the provided message for valid input', () => {
    const parsed = echoInputSchema.parse({ message: 'hello mcp' });
    expect(handleEcho(parsed)).toEqual({
      content: [{ type: 'text', text: 'hello mcp' }],
    });
  });

  it('rejects an empty message', () => {
    const result = echoInputSchema.safeParse({ message: '' });
    expect(result.success).toBe(false);
  });

  it('rejects a missing message', () => {
    const result = echoInputSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it('rejects unexpected properties', () => {
    const result = echoInputSchema.safeParse({ message: 'ok', extra: true });
    expect(result.success).toBe(false);
  });

  it('rejects a message that exceeds the length limit', () => {
    const result = echoInputSchema.safeParse({ message: 'x'.repeat(4001) });
    expect(result.success).toBe(false);
  });
});
