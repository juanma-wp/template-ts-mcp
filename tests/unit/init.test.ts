import { access, cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

async function copyTemplate(): Promise<string> {
  const target = await mkdtemp(path.join(os.tmpdir(), 'mcp-init-'));
  await cp(ROOT, target, {
    recursive: true,
    filter: (source) => {
      const relative = path.relative(ROOT, source);
      return (
        relative === '' ||
        (!relative.startsWith('node_modules') &&
          !relative.startsWith('dist') &&
          !relative.startsWith('.git') &&
          !relative.startsWith('coverage') &&
          !relative.startsWith('docs-site/node_modules') &&
          !relative.startsWith('docs-site/dist') &&
          !relative.startsWith('docs-site/.astro'))
      );
    },
  });
  return target;
}

async function initScriptExists(): Promise<boolean> {
  try {
    await access(path.join(ROOT, 'scripts', 'init.mjs'));
    return true;
  } catch {
    return false;
  }
}

describe('npm run init', () => {
  it('rewrites identity placeholders, keeps the server name, and removes itself', async () => {
    if (!(await initScriptExists())) {
      return;
    }

    const target = await copyTemplate();

    try {
      const result = spawnSync(
        process.execPath,
        [
          path.join(target, 'scripts', 'init.mjs'),
          '--package-name=@acme/hello-mcp',
          '--server-name=hello-mcp',
          '--description=Hello MCP server',
          '--owner=acme',
          '--repo=hello-mcp',
          '--author=Acme Dev',
        ],
        { cwd: path.join(target, 'src'), encoding: 'utf8' },
      );

      expect(result.status).toBe(0);

      const manifest = JSON.parse(await readFile(path.join(target, 'package.json'), 'utf8')) as {
        name: string;
        bin: Record<string, string>;
        scripts: Record<string, string>;
        private?: boolean;
      };
      const config = await readFile(path.join(target, 'src', 'config.ts'), 'utf8');
      const readme = await readFile(path.join(target, 'README.md'), 'utf8');
      const architecture = await readFile(path.join(target, 'docs', 'ARCHITECTURE.md'), 'utf8');
      const docsIndex = await readFile(
        path.join(target, 'docs-site', 'src', 'content', 'docs', 'index.md'),
        'utf8',
      );
      const serverJson = JSON.parse(await readFile(path.join(target, 'server.json'), 'utf8')) as {
        name: string;
        packages: Array<{ identifier: string }>;
      };
      const initializedManifest = manifest as typeof manifest & {
        homepage?: string;
        mcpName?: string;
      };

      expect(manifest.name).toBe('@acme/hello-mcp');
      expect(manifest.bin['hello-mcp']).toBe('./dist/cli.js');
      expect(manifest.scripts.init).toBeUndefined();
      expect(manifest.private).toBeUndefined();
      expect(initializedManifest.homepage).toBe('https://acme.github.io/hello-mcp/');
      expect(initializedManifest.mcpName).toBe('io.github.acme/hello-mcp');
      expect(config).toContain("export const SERVER_NAME = 'hello-mcp'");
      expect(config).not.toContain('@acme/hello-mcp');
      expect(readme).toContain('hello-mcp');
      expect(readme).not.toContain('{{SERVER_NAME}}');
      expect(readme).not.toContain('{{PACKAGE_NAME}}');
      expect(architecture).toContain('hello-mcp');
      expect(architecture).not.toContain('{{SERVER_NAME}}');
      expect(docsIndex).toContain('hello-mcp');
      expect(docsIndex).not.toContain('{{SERVER_NAME}}');
      expect(serverJson.name).toBe('io.github.acme/hello-mcp');
      expect(serverJson.packages[0]?.identifier).toBe('@acme/hello-mcp');
      const astroConfig = await readFile(
        path.join(target, 'docs-site', 'astro.config.mjs'),
        'utf8',
      );
      expect(astroConfig).toContain("process.env.DOCS_OWNER ?? 'acme'");
      expect(astroConfig).toContain("process.env.DOCS_REPO ?? 'hello-mcp'");
    } finally {
      await rm(target, { recursive: true, force: true });
    }
  });
});
