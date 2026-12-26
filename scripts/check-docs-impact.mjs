#!/usr/bin/env node

import { execFileSync } from 'node:child_process';

const SENSITIVE_PREFIXES = ['src/tools/', 'src/server.ts', 'src/cli.ts', 'src/config.ts'];
const README_PATH = 'README.md';
const CHANGELOG_PATH = 'CHANGELOG.md';
const USER_DOC_PREFIXES = [
  'docs/index.md',
  'docs/getting-started.md',
  'docs/clients.md',
  'docs/configuration.md',
  'docs/faq.md',
  'docs/changelog.md',
  'docs/tools/',
];
const LISTING_PATHS = ['package.json', 'server.json'];
const OPT_OUT_LABEL = 'skip-docs-impact';

export function touches(files, prefixes) {
  return files.some((file) =>
    prefixes.some((prefix) => file === prefix || file.startsWith(prefix)),
  );
}

export function evaluateDocsImpact({ files, labels }) {
  if (labels.includes(OPT_OUT_LABEL)) {
    return {
      ok: true,
      skipped: true,
      message: `Skipping docs impact check because label ${OPT_OUT_LABEL} is present.`,
    };
  }

  if (!touches(files, SENSITIVE_PREFIXES)) {
    return { ok: true, skipped: false, message: 'No tool, transport, or config changes detected.' };
  }

  const missing = [];
  if (!files.includes(README_PATH)) {
    missing.push(README_PATH);
  }
  if (!files.includes(CHANGELOG_PATH)) {
    missing.push(CHANGELOG_PATH);
  }
  if (!touches(files, USER_DOC_PREFIXES)) {
    missing.push('docs/ user-facing pages (tool reference or related docs)');
  }
  if (!touches(files, LISTING_PATHS)) {
    missing.push('package.json or server.json listing metadata');
  }

  if (missing.length > 0) {
    return {
      ok: false,
      skipped: false,
      message: [
        'This PR changes tools, transport, or config without updating user-facing documentation.',
        `Update: ${missing.join(', ')}.`,
        `Apply the ${OPT_OUT_LABEL} label only when a human agrees the docs and listings are unaffected.`,
      ].join('\n'),
    };
  }

  return { ok: true, skipped: false, message: 'Docs impact check passed.' };
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function changedFiles(baseRef) {
  const output = git(['diff', '--name-only', `${baseRef}...HEAD`]);
  return output === '' ? [] : output.split('\n');
}

function main() {
  const labels = (process.env.PR_LABELS ?? '')
    .split(',')
    .map((label) => label.trim())
    .filter(Boolean);
  const baseRef = process.env.BASE_REF ?? 'origin/main';
  const files = changedFiles(baseRef);
  const result = evaluateDocsImpact({ files, labels });

  if (!result.ok) {
    console.error(result.message);
    console.error(`Changed files:\n${files.join('\n')}`);
    process.exitCode = 1;
    return;
  }

  console.log(result.message);
}

const invokedDirectly = process.argv[1]?.endsWith('check-docs-impact.mjs');
if (invokedDirectly) {
  main();
}
