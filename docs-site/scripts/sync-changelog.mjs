#!/usr/bin/env node

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO_ROOT = path.resolve(SITE_ROOT, '..');
const CHANGELOG_PATH = path.join(REPO_ROOT, 'CHANGELOG.md');
const OUTPUT_PATH = path.join(SITE_ROOT, 'src', 'content', 'docs', 'changelog.md');

function stripTitle(markdown) {
  return markdown.replace(/^# Changelog\s*/u, '').trim();
}

async function main() {
  const changelog = await readFile(CHANGELOG_PATH, 'utf8');
  const body = stripTitle(changelog);
  const page = `---
title: Changelog
description: 'Release history for {{PACKAGE_NAME}}.'
---

This page is generated from [\`CHANGELOG.md\`]({{REPOSITORY_URL}}/blob/main/CHANGELOG.md) when the docs site is built.

${body}
`;

  await writeFile(OUTPUT_PATH, page);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
