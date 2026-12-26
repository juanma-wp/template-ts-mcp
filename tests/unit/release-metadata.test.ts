import { describe, expect, it } from 'vitest';
import {
  changelogHasVersion,
  evaluateReleaseMetadata,
} from '../../scripts/check-release-metadata.mjs';

const manifest = {
  name: '@acme/hello-mcp',
  version: '0.1.0',
  description: 'Hello MCP server',
  keywords: ['mcp'],
  homepage: 'https://acme.github.io/hello-mcp/',
  repository: { url: 'git+https://github.com/acme/hello-mcp.git' },
  mcpName: 'io.github.acme/hello-mcp',
};

const server = {
  name: 'io.github.acme/hello-mcp',
  version: '0.1.0',
  description: 'Hello MCP server',
  packages: [{ registryType: 'npm', identifier: '@acme/hello-mcp', version: '0.1.0' }],
};

describe('release metadata check', () => {
  it('accepts a matching changelog section', () => {
    expect(changelogHasVersion('# Changelog\n\n## 0.1.0\n', '0.1.0')).toBe(true);
    expect(changelogHasVersion('# Changelog\n\n## 0.2.0\n', '0.1.0')).toBe(false);
    expect(changelogHasVersion('# Changelog\n\n## 0.1.0 extra\n', '0.1.0')).toBe(false);
  });

  it('passes when versions and listings agree', () => {
    expect(
      evaluateReleaseMetadata({
        tagVersion: '0.1.0',
        manifest,
        server,
        changelog: '## 0.1.0\n',
      }),
    ).toEqual([]);
  });

  it('fails when server.json version drifts', () => {
    const errors = evaluateReleaseMetadata({
      tagVersion: '0.1.0',
      manifest,
      server: { ...server, version: '0.2.0' },
      changelog: '## 0.1.0\n',
    });
    expect(errors.some((error) => error.includes('server.json version'))).toBe(true);
  });

  it('fails when the changelog section is missing', () => {
    const errors = evaluateReleaseMetadata({
      manifest,
      server,
      changelog: '## 0.0.1\n',
    });
    expect(errors.some((error) => error.includes('CHANGELOG.md'))).toBe(true);
  });
});
