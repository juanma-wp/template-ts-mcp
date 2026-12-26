#!/usr/bin/env node

import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO_ROOT = path.resolve(SITE_ROOT, '..');
const SOURCE_DIR = path.join(REPO_ROOT, 'docs');
const OUTPUT_DIR = path.join(SITE_ROOT, 'src', 'content', 'docs');
const SKIP_FILES = new Set(['decisions/0000-template.md']);

export function extractTitle(markdown, fallback) {
  const heading = markdown.match(/^#\s+(.+)$/m);
  return heading?.[1]?.trim() || fallback;
}

export function stripFrontmatter(markdown) {
  return markdown.replace(/^---\n[\s\S]*?\n---\n*/, '');
}

export function siteSlugFromDocsPath(relativePath) {
  const withoutExt = relativePath.replace(/\.md$/i, '');
  const slug = withoutExt
    .split('/')
    .map((segment) => segment.toLowerCase())
    .join('/');
  if (slug === 'index') {
    return '';
  }
  return slug.endsWith('/index') ? slug.slice(0, -'/index'.length) : slug;
}

export function relativeSiteHref(fromRelativePath, targetSlug) {
  const fromSlug = siteSlugFromDocsPath(fromRelativePath);
  const fromParts = fromSlug === '' ? [] : fromSlug.split('/');
  const toParts = targetSlug === '' ? [] : targetSlug.split('/');
  let index = 0;
  while (
    index < fromParts.length &&
    index < toParts.length &&
    fromParts[index] === toParts[index]
  ) {
    index += 1;
  }

  const up = fromParts.length - index;
  const down = toParts.slice(index);
  const prefix = up === 0 ? './' : '../'.repeat(up);
  const dest = down.length === 0 ? '' : `${down.join('/')}/`;
  return `${prefix}${dest}` || './';
}

export function rewriteMarkdownLinks(markdown, fromRelativePath, repositoryUrl) {
  const fromDir = path.posix.dirname(fromRelativePath.replaceAll('\\', '/'));

  return markdown.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (full, text, href) => {
    if (/^[a-z]+:/i.test(href) || href.startsWith('#') || href.startsWith('/')) {
      return full;
    }

    const [rawPath, hash] = href.split('#');
    if (!rawPath) {
      return full;
    }

    const resolved = path.posix.normalize(path.posix.join(fromDir === '.' ? '' : fromDir, rawPath));
    const suffix = hash ? `#${hash}` : '';

    if (resolved === '../CHANGELOG.md' || resolved === 'CHANGELOG.md') {
      return `[${text}](${repositoryUrl}/blob/main/CHANGELOG.md${suffix})`;
    }
    if (resolved === '../README.md' || resolved === 'README.md') {
      return `[${text}](${repositoryUrl}#readme${suffix})`;
    }
    if (resolved === '../server.json' || resolved === 'server.json') {
      return `[${text}](${repositoryUrl}/blob/main/server.json${suffix})`;
    }
    if (resolved.startsWith('../')) {
      return `[${text}](${repositoryUrl}/blob/main/${resolved.replace(/^\.\.\//, '')}${suffix})`;
    }
    if (!resolved.endsWith('.md')) {
      return full;
    }

    const slug = siteSlugFromDocsPath(resolved);
    return `[${text}](${relativeSiteHref(fromRelativePath, slug)}${suffix})`;
  });
}

async function walkMarkdown(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkMarkdown(fullPath, relative)));
      continue;
    }
    if (entry.name.endsWith('.md')) {
      files.push(relative);
    }
  }
  return files;
}

function withTitle(markdown, fallback) {
  const body = stripFrontmatter(markdown).trimStart();
  const title = extractTitle(body, fallback);
  return `---\ntitle: ${JSON.stringify(title)}\n---\n\n${body}`;
}

async function main() {
  const owner = process.env.DOCS_OWNER ?? 'example';
  const repo = process.env.DOCS_REPO ?? 'mcp-server-template';
  const repository = process.env.GITHUB_REPOSITORY ?? `${owner}/${repo}`;
  const repositoryUrl = repository.startsWith('http')
    ? repository
    : `https://github.com/${repository}`;

  await rm(OUTPUT_DIR, { recursive: true, force: true });
  await mkdir(OUTPUT_DIR, { recursive: true });

  const files = await walkMarkdown(SOURCE_DIR);
  for (const relative of files) {
    if (SKIP_FILES.has(relative)) {
      continue;
    }

    const source = await readFile(path.join(SOURCE_DIR, relative), 'utf8');
    const rewritten = rewriteMarkdownLinks(source, relative, repositoryUrl);
    const output = withTitle(rewritten, path.basename(relative, '.md'));
    const destination = path.join(OUTPUT_DIR, relative);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, output);
  }

  const changelog = await readFile(path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
  const changelogBody = stripFrontmatter(changelog)
    .replace(/^# Changelog\s*/u, '')
    .trim();
  const changelogPage = withTitle(
    `# Changelog\n\nThis page is generated from [CHANGELOG.md](${repositoryUrl}/blob/main/CHANGELOG.md).\n\n${changelogBody}\n`,
    'Changelog',
  );
  await writeFile(path.join(OUTPUT_DIR, 'changelog.md'), changelogPage);
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
