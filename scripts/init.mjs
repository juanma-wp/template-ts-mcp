#!/usr/bin/env node

import { access, readdir, readFile, rmdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { stdin as input, stdout as output } from 'node:process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const PLACEHOLDERS = {
  DESCRIPTION: '{{DESCRIPTION}}',
  AUTHOR: '{{AUTHOR}}',
  OWNER: '{{OWNER}}',
  REPO: '{{REPO}}',
  PACKAGE_NAME: '{{PACKAGE_NAME}}',
  SERVER_NAME: '{{SERVER_NAME}}',
  BIN_NAME: '{{BIN_NAME}}',
  REPOSITORY_URL: '{{REPOSITORY_URL}}',
  MCP_NAME: '{{MCP_NAME}}',
};

const TEXT_FILES = [
  'README.md',
  'AGENTS.md',
  'CLAUDE.md',
  'SECURITY.md',
  'LICENSE',
  'CHANGELOG.md',
  'src/config.ts',
  'docs/ARCHITECTURE.md',
  'server.json',
  '.github/CODEOWNERS',
  '.github/PULL_REQUEST_TEMPLATE.md',
];

const TEXT_DIRECTORIES = ['docs-site', 'docs/decisions'];
const TEXT_EXTENSIONS = new Set([
  '.md',
  '.mdx',
  '.mjs',
  '.ts',
  '.json',
  '.yml',
  '.yaml',
  '.html',
  '.css',
]);
const SKIP_DIRECTORIES = new Set(['node_modules', 'dist', '.astro', '.git']);

function parseArgs(argv) {
  const values = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      continue;
    }

    const body = arg.slice(2);
    const eq = body.indexOf('=');
    if (eq !== -1) {
      values[body.slice(0, eq)] = body.slice(eq + 1);
      continue;
    }

    const next = argv[i + 1];
    if (!next || next.startsWith('--')) {
      values[body] = 'true';
      continue;
    }
    values[body] = next;
    i += 1;
  }
  return values;
}

function assertPackageName(name) {
  const pattern = /^(?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
  if (!pattern.test(name)) {
    throw new Error(`Invalid npm package name: ${name}`);
  }
}

function assertBinName(name) {
  if (!/^[a-z0-9-~][a-z0-9-._~]*$/.test(name)) {
    throw new Error(`Invalid bin name: ${name}`);
  }
}

function assertSlug(value, label) {
  if (!/^[A-Za-z0-9_.-]+$/.test(value)) {
    throw new Error(`Invalid ${label}: ${value}`);
  }
}

function deriveBinName(packageName) {
  return packageName.includes('/') ? packageName.split('/')[1] : packageName;
}

async function promptMissing(answers) {
  if (!input.isTTY) {
    return answers;
  }

  const rl = readline.createInterface({ input, output });
  try {
    const ask = async (key, label, fallback) => {
      if (answers[key]) {
        return answers[key];
      }
      const suffix = fallback ? ` (${fallback})` : '';
      const value = (await rl.question(`${label}${suffix}: `)).trim();
      return value || fallback || '';
    };

    answers.packageName = await ask('packageName', 'npm package name', answers.packageName);
    answers.serverName = await ask('serverName', 'MCP server name', answers.serverName);
    answers.description = await ask('description', 'Package description', answers.description);
    answers.owner = await ask('owner', 'GitHub owner (user or org)', answers.owner);
    answers.repo = await ask('repo', 'GitHub repository name', answers.repo);
    answers.author = await ask('author', 'Author', answers.author);
    answers.binName = await ask('binName', 'CLI bin name', deriveBinName(answers.packageName));
  } finally {
    rl.close();
  }

  return answers;
}

function replaceAll(content, replacements) {
  let next = content;
  for (const [from, to] of replacements) {
    next = next.split(from).join(to);
  }
  return next;
}

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function rewriteTextFile(filePath, replacements) {
  if (!(await fileExists(filePath))) {
    return;
  }
  const original = await readFile(filePath, 'utf8');
  const updated = replaceAll(original, replacements);
  if (updated !== original) {
    await writeFile(filePath, updated);
  }
}

async function rewriteTextDirectory(directory, replacements) {
  if (!(await fileExists(directory))) {
    return;
  }

  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_DIRECTORIES.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await rewriteTextDirectory(fullPath, replacements);
      continue;
    }
    if (TEXT_EXTENSIONS.has(path.extname(entry.name))) {
      await rewriteTextFile(fullPath, replacements);
    }
  }
}

async function rewriteDocsSiteIdentity(answers) {
  const configPath = path.join(ROOT, 'docs-site', 'astro.config.mjs');
  if (!(await fileExists(configPath))) {
    return;
  }

  const original = await readFile(configPath, 'utf8');
  const updated = original
    .replace("process.env.DOCS_OWNER ?? 'example'", `process.env.DOCS_OWNER ?? '${answers.owner}'`)
    .replace(
      "process.env.DOCS_REPO ?? 'mcp-server-template'",
      `process.env.DOCS_REPO ?? '${answers.repo}'`,
    );
  if (updated !== original) {
    await writeFile(configPath, updated);
  }
}

async function truncateRegistryDescription() {
  const serverPath = path.join(ROOT, 'server.json');
  if (!(await fileExists(serverPath))) {
    return;
  }

  const server = JSON.parse(await readFile(serverPath, 'utf8'));
  if (typeof server.description === 'string' && server.description.length > 100) {
    server.description = `${server.description.slice(0, 97)}...`;
    await writeFile(serverPath, `${JSON.stringify(server, null, 2)}\n`);
  }
}

async function rewritePackageJson(answers) {
  const packagePath = path.join(ROOT, 'package.json');
  const manifest = JSON.parse(await readFile(packagePath, 'utf8'));
  manifest.name = answers.packageName;
  manifest.description = answers.description;
  manifest.author = answers.author;
  delete manifest.private;
  manifest.bin = {
    [answers.binName]: './dist/cli.js',
  };
  manifest.repository = {
    type: 'git',
    url: `git+${answers.repositoryUrl}.git`,
  };
  manifest.homepage = `https://${answers.owner}.github.io/${answers.repo}/`;
  manifest.mcpName = answers.mcpName;
  manifest.bugs = {
    url: `${answers.repositoryUrl}/issues`,
  };

  if (manifest.scripts?.init) {
    delete manifest.scripts.init;
  }

  await writeFile(packagePath, `${JSON.stringify(manifest, null, 2)}\n`);
}

async function rewriteLockfile(answers) {
  const lockPath = path.join(ROOT, 'package-lock.json');
  if (!(await fileExists(lockPath))) {
    return;
  }

  const lock = JSON.parse(await readFile(lockPath, 'utf8'));
  lock.name = answers.packageName;
  if (lock.packages?.['']) {
    lock.packages[''].name = answers.packageName;
    lock.packages[''].bin = {
      [answers.binName]: 'dist/cli.js',
    };
  }
  await writeFile(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const answers = await promptMissing({
    packageName: args['package-name'] ?? process.env.INIT_PACKAGE_NAME ?? '',
    serverName: args['server-name'] ?? process.env.INIT_SERVER_NAME ?? '',
    description: args.description ?? process.env.INIT_DESCRIPTION ?? '',
    owner: args.owner ?? process.env.INIT_OWNER ?? '',
    repo: args.repo ?? process.env.INIT_REPO ?? '',
    author: args.author ?? process.env.INIT_AUTHOR ?? '',
    binName: args['bin-name'] ?? process.env.INIT_BIN_NAME ?? '',
  });

  if (
    !answers.packageName ||
    !answers.serverName ||
    !answers.description ||
    !answers.owner ||
    !answers.repo ||
    !answers.author
  ) {
    throw new Error(
      'Missing required values. Pass --package-name, --server-name, --description, --owner, --repo and --author, or run interactively.',
    );
  }

  if (!answers.binName) {
    answers.binName = deriveBinName(answers.packageName);
  }

  assertPackageName(answers.packageName);
  assertBinName(answers.binName);
  assertSlug(answers.owner, 'owner');
  assertSlug(answers.repo, 'repo');
  answers.repositoryUrl = `https://github.com/${answers.owner}/${answers.repo}`;
  answers.mcpName = `io.github.${answers.owner}/${answers.serverName}`;

  const replacements = [
    [PLACEHOLDERS.DESCRIPTION, answers.description],
    [PLACEHOLDERS.AUTHOR, answers.author],
    [PLACEHOLDERS.OWNER, answers.owner],
    [PLACEHOLDERS.REPO, answers.repo],
    [PLACEHOLDERS.PACKAGE_NAME, answers.packageName],
    [PLACEHOLDERS.SERVER_NAME, answers.serverName],
    [PLACEHOLDERS.BIN_NAME, answers.binName],
    [PLACEHOLDERS.REPOSITORY_URL, answers.repositoryUrl],
    [PLACEHOLDERS.MCP_NAME, answers.mcpName],
  ];

  await rewritePackageJson(answers);
  await rewriteLockfile(answers);

  for (const relative of TEXT_FILES) {
    await rewriteTextFile(path.join(ROOT, relative), replacements);
  }

  for (const relative of TEXT_DIRECTORIES) {
    await rewriteTextDirectory(path.join(ROOT, relative), replacements);
  }

  await truncateRegistryDescription();
  await rewriteDocsSiteIdentity(answers);

  const initScript = path.join(ROOT, 'scripts', 'init.mjs');
  if (await fileExists(initScript)) {
    await unlink(initScript);
  }

  const scriptsDir = path.join(ROOT, 'scripts');
  if (await fileExists(scriptsDir)) {
    const remaining = await readdir(scriptsDir);
    if (remaining.length === 0) {
      await rmdir(scriptsDir);
    }
  }

  console.log(`Initialized ${answers.packageName} for ${answers.owner}/${answers.repo}.`);
  console.log('Next: npm run check');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
