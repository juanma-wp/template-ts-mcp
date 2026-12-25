import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { getAllowedRoot, MAX_READ_BYTES } from '../config.js';
import { PathAccessError, resolvePathWithinRoot } from '../security/paths.js';
import { wrapUntrustedContent } from '../security/untrusted.js';
import { errorResult, textResult, type ToolTextResult } from './result.js';

const SENSITIVE_BASENAME = /^(?:\.env(?:\..+)?|id_rsa|id_ed25519|.*\.(?:pem|key))$/i;

export const readTextFileInputSchema = z
  .object({
    path: z
      .string()
      .min(1)
      .max(1024)
      .describe('Path relative to MCP_ALLOWED_ROOT (defaults to the server working directory).'),
  })
  .strict();

export type ReadTextFileInput = z.infer<typeof readTextFileInputSchema>;

function isSensitivePath(resolvedPath: string): boolean {
  const segments = resolvedPath.split(path.sep);
  if (segments.includes('.git')) {
    return true;
  }

  const base = path.basename(resolvedPath);
  return SENSITIVE_BASENAME.test(base);
}

export async function handleReadTextFile(
  input: ReadTextFileInput,
  signal?: AbortSignal,
): Promise<ToolTextResult> {
  try {
    const resolved = await resolvePathWithinRoot(getAllowedRoot(), input.path);
    if (isSensitivePath(resolved)) {
      return errorResult('Refusing to read a sensitive path');
    }

    const handle = await open(resolved, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const info = await handle.stat();
      if (!info.isFile()) {
        return errorResult('Path is not a regular file');
      }
      if (info.nlink > 1) {
        return errorResult('Refusing to read a hard-linked file');
      }
      if (info.size > MAX_READ_BYTES) {
        return errorResult(`File exceeds the ${MAX_READ_BYTES} byte read limit`);
      }

      const body = await handle.readFile({ encoding: 'utf8', signal });
      return textResult(wrapUntrustedContent('filesystem', body));
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (error instanceof PathAccessError) {
      return errorResult(error.message);
    }
    if (error instanceof Error && error.name === 'AbortError') {
      return errorResult('File read was aborted');
    }

    return errorResult('Unable to read the requested file');
  }
}
