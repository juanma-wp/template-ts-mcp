import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { handleReadTextFile, readTextFileInputSchema } from '../../src/tools/read-text-file.js';

const originalRoot = process.env.MCP_ALLOWED_ROOT;

afterEach(() => {
  if (originalRoot === undefined) {
    delete process.env.MCP_ALLOWED_ROOT;
  } else {
    process.env.MCP_ALLOWED_ROOT = originalRoot;
  }
});

async function withTempRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'mcp-read-'));
  process.env.MCP_ALLOWED_ROOT = root;
  return root;
}

describe('read_text_file tool', () => {
  it('reads a file inside the allowed root and marks the content untrusted', async () => {
    const root = await withTempRoot();
    await writeFile(path.join(root, 'note.txt'), 'safe contents', 'utf8');

    const parsed = readTextFileInputSchema.parse({ path: 'note.txt' });
    const result = await handleReadTextFile(parsed);
    const text = result.content[0]?.text ?? '';

    expect(result.isError).toBeUndefined();
    expect(text).toContain('BEGIN UNTRUSTED CONTENT (filesystem)');
    expect(text).toContain('safe contents');
    expect(text).toContain('END UNTRUSTED CONTENT (filesystem)');
  });

  it('rejects path traversal outside the allowed root', async () => {
    await withTempRoot();
    const parsed = readTextFileInputSchema.parse({ path: '../secret.txt' });
    const result = await handleReadTextFile(parsed);

    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toMatch(/escapes the allowed root/);
  });

  it('rejects a symlink that escapes the allowed root', async () => {
    const root = await withTempRoot();
    const outside = await mkdtemp(path.join(os.tmpdir(), 'mcp-outside-'));
    await writeFile(path.join(outside, 'secret.txt'), 'nope', 'utf8');
    await symlink(path.join(outside, 'secret.txt'), path.join(root, 'link.txt'));

    const parsed = readTextFileInputSchema.parse({ path: 'link.txt' });
    const result = await handleReadTextFile(parsed);

    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toMatch(/escapes the allowed root/);
  });

  it('rejects a missing path argument', () => {
    const result = readTextFileInputSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it('rejects unexpected properties', () => {
    const result = readTextFileInputSchema.safeParse({ path: 'note.txt', encoding: 'utf8' });
    expect(result.success).toBe(false);
  });

  it('rejects directories', async () => {
    const root = await withTempRoot();
    await mkdir(path.join(root, 'subdir'));

    const parsed = readTextFileInputSchema.parse({ path: 'subdir' });
    const result = await handleReadTextFile(parsed);

    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toMatch(/not a regular file/);
  });
});
