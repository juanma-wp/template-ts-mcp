import { describe, expect, it } from 'vitest';
import {
  extractTitle,
  rewriteMarkdownLinks,
  siteSlugFromDocsPath,
} from '../../docs-site/scripts/sync-content.mjs';

describe('docs site content sync', () => {
  it('derives titles from the first Markdown heading', () => {
    expect(extractTitle('# Getting started\n\nBody\n', 'fallback')).toBe('Getting started');
  });

  it('maps docs paths to Starlight slugs', () => {
    expect(siteSlugFromDocsPath('index.md')).toBe('');
    expect(siteSlugFromDocsPath('tools/index.md')).toBe('tools');
    expect(siteSlugFromDocsPath('ARCHITECTURE.md')).toBe('architecture');
  });

  it('rewrites GitHub .md links to site routes and repository files', () => {
    const rewritten = rewriteMarkdownLinks(
      'See [Client setup](clients.md) and [README](../README.md).',
      'getting-started.md',
      'https://github.com/acme/hello-mcp',
    );
    expect(rewritten).toContain('[Client setup](../clients/)');
    expect(rewritten).toContain('[README](https://github.com/acme/hello-mcp#readme)');
  });
});
