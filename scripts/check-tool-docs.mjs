#!/usr/bin/env node

import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOL_DOCS_DIR = path.join(ROOT, 'docs-site', 'src', 'content', 'docs', 'tools');
const REQUIRED_PAGES = [
  'docs-site/src/content/docs/index.md',
  'docs-site/src/content/docs/getting-started.md',
  'docs-site/src/content/docs/clients.md',
  'docs-site/src/content/docs/configuration.md',
  'docs-site/src/content/docs/faq.md',
  'docs-site/src/content/docs/changelog.md',
  'docs-site/src/content/docs/tools/index.md',
];
const REQUIRED_SECTIONS = ['## Inputs', '## Outputs', '## Errors', '## Security notes'];

export function toolDocSlug(toolName) {
  return toolName.replaceAll('_', '-');
}

export function extractReadmeTools(readme) {
  const start = readme.indexOf('<!-- tool-list:start -->');
  const end = readme.indexOf('<!-- tool-list:end -->');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error(
      'README.md must wrap the tool table in <!-- tool-list:start --> and <!-- tool-list:end -->.',
    );
  }

  const table = readme.slice(start, end);
  const names = [];
  for (const line of table.split('\n')) {
    const match = line.match(/^\|\s*`([^`]+)`\s*\|/);
    if (match?.[1]) {
      names.push(match[1]);
    }
  }
  return names;
}

export function extractSchemaProperties(schema) {
  if (!schema || typeof schema !== 'object') {
    return [];
  }

  const properties = schema.properties;
  if (!properties || typeof properties !== 'object') {
    return [];
  }

  return Object.keys(properties);
}

export function parseToolFrontmatter(markdown) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---/);
  if (!match?.[1]) {
    return {};
  }

  const fields = {};
  for (const line of match[1].split('\n')) {
    const field = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (field?.[1]) {
      fields[field[1]] = field[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return fields;
}

export function compareNameSets(label, expected, actual) {
  const expectedSet = new Set(expected);
  const actualSet = new Set(actual);
  const missing = [...expectedSet].filter((name) => !actualSet.has(name)).sort();
  const extra = [...actualSet].filter((name) => !expectedSet.has(name)).sort();
  const errors = [];
  if (missing.length > 0) {
    errors.push(`${label} is missing: ${missing.join(', ')}`);
  }
  if (extra.length > 0) {
    errors.push(`${label} mentions unknown tools: ${extra.join(', ')}`);
  }
  return errors;
}

export function changelogHeadings(markdown) {
  return [...markdown.matchAll(/^##\s+(\S+)/gm)].map((match) => match[1]);
}

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function definedEnv(source) {
  const env = {};
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined) {
      env[key] = value;
    }
  }
  return env;
}

export async function listRegisteredTools(root = ROOT) {
  const cliPath = path.join(root, 'dist', 'cli.js');
  if (!(await fileExists(cliPath))) {
    throw new Error('dist/cli.js is missing. Run npm run build before checking tool docs.');
  }

  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [cliPath],
    env: definedEnv(process.env),
    stderr: 'pipe',
  });
  const client = new Client({ name: 'tool-docs-check', version: '0.0.0' });

  try {
    await client.connect(transport);
    const listed = await client.listTools();
    return listed.tools.map((tool) => ({
      name: tool.name,
      description: tool.description ?? '',
      inputSchema: tool.inputSchema ?? {},
    }));
  } finally {
    await client.close();
  }
}

async function loadToolPages() {
  if (!(await fileExists(TOOL_DOCS_DIR))) {
    throw new Error('docs-site/src/content/docs/tools is missing.');
  }

  const entries = await readdir(TOOL_DOCS_DIR);
  const pages = [];
  for (const entry of entries) {
    if (!entry.endsWith('.md') || entry === 'index.md') {
      continue;
    }
    const markdown = await readFile(path.join(TOOL_DOCS_DIR, entry), 'utf8');
    const frontmatter = parseToolFrontmatter(markdown);
    pages.push({
      file: entry,
      slug: entry.replace(/\.md$/, ''),
      tool: frontmatter.tool ?? '',
      markdown,
    });
  }
  return pages;
}

export async function collectToolDocErrors(options = {}) {
  const root = options.root ?? ROOT;
  const tools = options.tools ?? (await listRegisteredTools(root));
  const errors = [];

  for (const relative of REQUIRED_PAGES) {
    if (!(await fileExists(path.join(root, relative)))) {
      errors.push(`Missing required docs page: ${relative}`);
    }
  }

  const readme = await readFile(path.join(root, 'README.md'), 'utf8');
  const readmeTools = extractReadmeTools(readme);
  const registeredNames = tools.map((tool) => tool.name).sort();
  errors.push(...compareNameSets('README tool list', registeredNames, readmeTools));

  const pages = options.pages ?? (await loadToolPages());
  const documentedNames = pages.map((page) => page.tool).filter(Boolean);
  errors.push(...compareNameSets('Docs tool pages', registeredNames, documentedNames));

  const toolsByName = new Map(tools.map((tool) => [tool.name, tool]));
  for (const page of pages) {
    if (!page.tool) {
      errors.push(`${page.file} is missing frontmatter field "tool".`);
      continue;
    }

    const expectedSlug = toolDocSlug(page.tool);
    if (page.slug !== expectedSlug) {
      errors.push(`${page.file} should be named ${expectedSlug}.md for tool ${page.tool}.`);
    }

    const tool = toolsByName.get(page.tool);
    if (!tool) {
      continue;
    }

    for (const section of REQUIRED_SECTIONS) {
      if (!page.markdown.includes(section)) {
        errors.push(`${page.file} is missing section "${section}".`);
      }
    }

    if (tool.description && !page.markdown.includes(tool.description)) {
      errors.push(`${page.file} does not include the registered tool description.`);
    }

    for (const property of extractSchemaProperties(tool.inputSchema)) {
      const mentioned =
        page.markdown.includes(`\`${property}\``) || page.markdown.includes(`| \`${property}\``);
      if (!mentioned) {
        errors.push(
          `${page.file} does not document input property "${property}" from the live schema.`,
        );
      }
    }

    if (
      tool.inputSchema?.additionalProperties === false &&
      !/strict|unknown properties|extra properties/i.test(page.markdown)
    ) {
      errors.push(`${page.file} should note that unknown input properties are rejected.`);
    }
  }

  const changelog = await readFile(path.join(root, 'CHANGELOG.md'), 'utf8');
  const docsChangelog = await readFile(
    path.join(root, 'docs-site', 'src', 'content', 'docs', 'changelog.md'),
    'utf8',
  );
  const changelogVersions = changelogHeadings(changelog);
  const docsVersions = changelogHeadings(docsChangelog);
  errors.push(...compareNameSets('Docs changelog', changelogVersions, docsVersions));

  return errors;
}

async function main() {
  const errors = await collectToolDocErrors();
  if (errors.length > 0) {
    for (const error of errors) {
      console.error(error);
    }
    process.exitCode = 1;
    return;
  }

  console.log('Tool documentation matches the registered MCP tools and Zod input schemas.');
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
