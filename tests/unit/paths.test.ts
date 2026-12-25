import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PathAccessError, resolvePathWithinRoot } from '../../src/security/paths.js';

describe('resolvePathWithinRoot', () => {
  it('resolves a relative path inside the root', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'mcp-paths-'));
    const file = path.join(root, 'inside.txt');
    await writeFile(file, 'ok', 'utf8');

    await expect(resolvePathWithinRoot(root, 'inside.txt')).resolves.toBe(file);
  });

  it('rejects parent-directory traversal', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'mcp-paths-'));
    await expect(resolvePathWithinRoot(root, '../outside.txt')).rejects.toBeInstanceOf(
      PathAccessError,
    );
  });

  it('rejects NUL bytes', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'mcp-paths-'));
    await expect(resolvePathWithinRoot(root, 'file\0.txt')).rejects.toBeInstanceOf(PathAccessError);
  });

  it('allows a file whose name starts with two dots', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'mcp-paths-'));
    const file = path.join(root, '..foo');
    await writeFile(file, 'ok', 'utf8');

    await expect(resolvePathWithinRoot(root, '..foo')).resolves.toBe(file);
  });
});
