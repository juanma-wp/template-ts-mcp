import { describe, expect, it } from 'vitest';
import { findCommittedDocsSiteContent } from '../../scripts/check-docs-site-purity.mjs';

describe('docs-site purity check', () => {
  it('allows config and build glue', () => {
    expect(
      findCommittedDocsSiteContent([
        'docs-site/astro.config.mjs',
        'docs-site/src/content.config.ts',
        'docs-site/scripts/sync-content.mjs',
      ]),
    ).toEqual([]);
  });

  it('fails when markdown content is committed under docs-site', () => {
    expect(findCommittedDocsSiteContent(['docs-site/src/content/docs/getting-started.md'])).toEqual(
      ['docs-site/src/content/docs/getting-started.md'],
    );
  });
});
