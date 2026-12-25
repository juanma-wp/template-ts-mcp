import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

interface PackageManifest {
  version: string;
}

function isPackageManifest(value: unknown): value is PackageManifest {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    typeof value.version === 'string'
  );
}

const manifest: unknown = require('../package.json');

if (!isPackageManifest(manifest)) {
  throw new Error('package.json is missing a string version field');
}

/** Package version reported to MCP clients during initialization. */
export const PACKAGE_VERSION = manifest.version;
