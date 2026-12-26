#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_EXTENSIONS = new Set(['.md', '.mdx', '.mdoc']);

export function findCommittedDocsSiteContent(files) {
  return files.filter((file) => {
    if (!file.startsWith('docs-site/')) {
      return false;
    }
    return CONTENT_EXTENSIONS.has(path.extname(file).toLowerCase());
  });
}

function trackedDocsSiteFiles() {
  const output = execFileSync('git', ['ls-files', 'docs-site'], {
    cwd: ROOT,
    encoding: 'utf8',
  }).trim();
  return output === '' ? [] : output.split('\n');
}

function main() {
  const extras = findCommittedDocsSiteContent(trackedDocsSiteFiles());
  if (extras.length > 0) {
    console.error('docs-site/ may contain only site config, theme, and build glue.');
    console.error('Move documentation content to docs/. Unexpected files:');
    for (const file of extras) {
      console.error(`- ${file}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log('docs-site/ contains no committed documentation content.');
}

const invokedDirectly = process.argv[1]?.endsWith('check-docs-site-purity.mjs');
if (invokedDirectly) {
  main();
}
