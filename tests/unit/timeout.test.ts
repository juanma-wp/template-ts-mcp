import { describe, expect, it } from 'vitest';
import { TimeoutError, withTimeout } from '../../src/timeout.js';

describe('withTimeout', () => {
  it('resolves when the operation finishes in time', async () => {
    await expect(withTimeout(Promise.resolve('ok'), 100, 'fast')).resolves.toBe('ok');
  });

  it('rejects when the operation exceeds the timeout', async () => {
    const slow = new Promise<string>((resolve) => {
      setTimeout(() => {
        resolve('late');
      }, 50);
    });

    await expect(withTimeout(slow, 10, 'slow')).rejects.toBeInstanceOf(TimeoutError);
  });
});
