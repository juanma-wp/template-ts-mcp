import { link, mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises';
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
    expect(text).toMatch(/BEGIN UNTRUSTED CONTENT \(filesystem:[0-9a-f]+\)/);
    expect(text).toContain('safe contents');
    expect(text).toMatch(/END UNTRUSTED CONTENT \(filesystem:[0-9a-f]+\)/);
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

  it('reads a file named ..foo inside the allowed root', async () => {
    const root = await withTempRoot();
    await writeFile(path.join(root, '..foo'), 'dotted', 'utf8');

    const parsed = readTextFileInputSchema.parse({ path: '..foo' });
    const result = await handleReadTextFile(parsed);

    expect(result.isError).toBeUndefined();
    expect(result.content[0]?.text).toContain('dotted');
  });

  it('refuses .env files and hard links', async () => {
    const root = await withTempRoot();
    await writeFile(path.join(root, '.env'), 'SECRET=1', 'utf8');
    const outside = await mkdtemp(path.join(os.tmpdir(), 'mcp-hardlink-'));
    await writeFile(path.join(outside, 'secret.txt'), 'linked-secret', 'utf8');
    await link(path.join(outside, 'secret.txt'), path.join(root, 'alias.txt'));

    const envResult = await handleReadTextFile(readTextFileInputSchema.parse({ path: '.env' }));
    const linkResult = await handleReadTextFile(
      readTextFileInputSchema.parse({ path: 'alias.txt' }),
    );

    expect(envResult.isError).toBe(true);
    expect(linkResult.isError).toBe(true);
    expect(linkResult.content[0]?.text).not.toContain('linked-secret');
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
