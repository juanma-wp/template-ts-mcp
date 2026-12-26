#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLACEHOLDER = /\{\{[A-Z0-9_]+\}\}/;
const MAX_REGISTRY_DESCRIPTION = 100;

export function hasPlaceholder(value) {
  return typeof value === 'string' && PLACEHOLDER.test(value);
}

export function changelogHasVersion(changelog, version) {
  const pattern = new RegExp(`^##\\s+${version.replaceAll('.', '\\.')}\\s*$`, 'm');
  return pattern.test(changelog);
}

export function evaluateReleaseMetadata({
  tagVersion,
  manifest,
  server,
  changelog,
  allowPlaceholders = false,
}) {
  const errors = [];
  const version = manifest.version;

  if (tagVersion && tagVersion !== version) {
    errors.push(`Tag version ${tagVersion} does not match package.json version ${version}.`);
  }

  if (!changelogHasVersion(changelog, version)) {
    errors.push(`CHANGELOG.md is missing a "## ${version}" section.`);
  }

  if (!manifest.description || (!allowPlaceholders && hasPlaceholder(manifest.description))) {
    errors.push('package.json description is missing.');
  }
  if (!Array.isArray(manifest.keywords) || manifest.keywords.length === 0) {
    errors.push('package.json keywords must be a non-empty array.');
  }
  if (!manifest.homepage || (!allowPlaceholders && hasPlaceholder(String(manifest.homepage)))) {
    errors.push('package.json homepage is missing.');
  }
  const repositoryUrl =
    typeof manifest.repository === 'string' ? manifest.repository : manifest.repository?.url;
  if (!repositoryUrl || (!allowPlaceholders && hasPlaceholder(repositoryUrl))) {
    errors.push('package.json repository is missing.');
  }

  if (!server || typeof server !== 'object') {
    errors.push('server.json is missing or invalid.');
    return errors;
  }

  if (server.version !== version) {
    errors.push(
      `server.json version ${server.version} does not match package.json version ${version}.`,
    );
  }

  const npmPackage = Array.isArray(server.packages)
    ? server.packages.find((entry) => entry?.registryType === 'npm')
    : undefined;
  if (!npmPackage) {
    errors.push('server.json must include an npm package entry.');
  } else {
    if (npmPackage.version !== version) {
      errors.push(
        `server.json package version ${npmPackage.version} does not match package.json version ${version}.`,
      );
    }
    if (
      npmPackage.identifier !== manifest.name &&
      !(allowPlaceholders && hasPlaceholder(npmPackage.identifier))
    ) {
      errors.push('server.json npm identifier must match package.json name.');
    }
  }

  if (typeof server.description !== 'string' || server.description.length === 0) {
    errors.push('server.json description is missing.');
  } else if (server.description.length > MAX_REGISTRY_DESCRIPTION) {
    errors.push(`server.json description must be ${MAX_REGISTRY_DESCRIPTION} characters or fewer.`);
  }

  if (!allowPlaceholders) {
    if (hasPlaceholder(server.name) || hasPlaceholder(manifest.mcpName)) {
      errors.push(
        'Replace MCP Registry placeholders in package.json mcpName and server.json name.',
      );
    }
    if (manifest.mcpName && server.name !== manifest.mcpName) {
      errors.push('package.json mcpName must match server.json name.');
    }
    if (!manifest.mcpName) {
      errors.push('package.json mcpName is required for MCP Registry publishing.');
    }
  }

  return errors;
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function main() {
  const manifest = await readJson(path.join(ROOT, 'package.json'));
  const server = await readJson(path.join(ROOT, 'server.json'));
  const changelog = await readFile(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  const tagVersion = process.env.RELEASE_VERSION ?? '';
  const allowPlaceholders =
    process.env.ALLOW_LISTING_PLACEHOLDERS === 'true' || manifest.private === true;

  const errors = evaluateReleaseMetadata({
    tagVersion,
    manifest,
    server,
    changelog,
    allowPlaceholders,
  });

  if (errors.length > 0) {
    for (const error of errors) {
      console.error(error);
    }
    process.exitCode = 1;
    return;
  }

  console.log('Release metadata, changelog, and server.json are consistent.');
}

const invokedDirectly = process.argv[1]?.endsWith('check-release-metadata.mjs');
if (invokedDirectly) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
