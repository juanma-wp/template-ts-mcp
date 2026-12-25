import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger } from '../../src/logger.js';

describe('logger', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('writes to stderr and redacts secret fields', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    logger.info('startup', { token: 'super-secret', tool: 'echo' });

    expect(spy).toHaveBeenCalledTimes(1);
    const line = String(spy.mock.calls[0]?.[0]);
    expect(line).toContain('[REDACTED]');
    expect(line).not.toContain('super-secret');
    expect(line).toContain('echo');
  });
});
