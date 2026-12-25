import { readFile, stat } from 'node:fs/promises';
import { z } from 'zod';
import { getAllowedRoot, MAX_READ_BYTES } from '../config.js';
import { PathAccessError, resolvePathWithinRoot } from '../security/paths.js';
import { wrapUntrustedContent } from '../security/untrusted.js';
import { errorResult, textResult, type ToolTextResult } from './result.js';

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

export async function handleReadTextFile(input: ReadTextFileInput): Promise<ToolTextResult> {
  try {
    const resolved = await resolvePathWithinRoot(getAllowedRoot(), input.path);
    const info = await stat(resolved);

    if (!info.isFile()) {
      return errorResult('Path is not a regular file');
    }

    if (info.size > MAX_READ_BYTES) {
      return errorResult(`File exceeds the ${MAX_READ_BYTES} byte read limit`);
    }

    const body = await readFile(resolved, 'utf8');
    return textResult(wrapUntrustedContent('filesystem', body));
  } catch (error) {
    if (error instanceof PathAccessError) {
      return errorResult(error.message);
    }

    return errorResult('Unable to read the requested file');
  }
}
