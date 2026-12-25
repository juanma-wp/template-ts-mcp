#!/usr/bin/env node

import { execFileSync } from 'node:child_process';

const SENSITIVE_PREFIXES = ['src/tools/', 'src/server.ts', 'src/cli.ts', 'src/config.ts'];
const DOC_PREFIXES = ['docs/ARCHITECTURE.md', 'docs/decisions/'];
const OPT_OUT_LABEL = 'skip-architecture-docs';

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function changedFiles(baseRef) {
  const output = git(['diff', '--name-only', `${baseRef}...HEAD`]);
  return output === '' ? [] : output.split('\n');
}

function touches(files, prefixes) {
  return files.some((file) =>
    prefixes.some((prefix) => file === prefix || file.startsWith(prefix)),
  );
}

function main() {
  const labels = (process.env.PR_LABELS ?? '')
    .split(',')
    .map((label) => label.trim())
    .filter(Boolean);

  if (labels.includes(OPT_OUT_LABEL)) {
    console.log(`Skipping architecture doc check because label ${OPT_OUT_LABEL} is present.`);
    return;
  }

  const baseRef = process.env.BASE_REF ?? 'origin/main';
  const files = changedFiles(baseRef);
  const sensitive = touches(files, SENSITIVE_PREFIXES);
  const documented = touches(files, DOC_PREFIXES);

  if (sensitive && !documented) {
    console.error(
      'This PR changes tools, transport, or config without updating docs/ARCHITECTURE.md or adding an ADR under docs/decisions/.',
    );
    console.error(`Changed files:\n${files.join('\n')}`);
    console.error(
      `Add the docs, or apply the ${OPT_OUT_LABEL} label if a human agrees the docs are unaffected.`,
    );
    process.exitCode = 1;
    return;
  }

  console.log('Architecture documentation check passed.');
}

main();
