import { realpath } from 'node:fs/promises';
import path from 'node:path';

export class PathAccessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PathAccessError';
  }
}

function isInsideRoot(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  return (
    relative === '' ||
    (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))
  );
}

/**
 * Resolve a user-supplied path and ensure it stays inside `allowedRoot`.
 * Uses realpath so symlink escapes are rejected.
 */
export async function resolvePathWithinRoot(
  allowedRoot: string,
  userPath: string,
): Promise<string> {
  if (userPath.includes('\0')) {
    throw new PathAccessError('Path contains a NUL byte');
  }

  const resolvedRoot = path.resolve(allowedRoot);
  const resolvedCandidate = path.resolve(resolvedRoot, userPath);

  if (!isInsideRoot(resolvedRoot, resolvedCandidate)) {
    throw new PathAccessError('Path escapes the allowed root');
  }

  let realRoot: string;
  try {
    realRoot = await realpath(resolvedRoot);
  } catch {
    throw new PathAccessError('Allowed root is not accessible');
  }

  let realCandidate: string;
  try {
    realCandidate = await realpath(resolvedCandidate);
  } catch {
    throw new PathAccessError('Path does not exist or is not accessible');
  }

  if (!isInsideRoot(realRoot, realCandidate)) {
    throw new PathAccessError('Path escapes the allowed root');
  }

  return realCandidate;
}
