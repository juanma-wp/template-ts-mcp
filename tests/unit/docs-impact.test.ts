import { describe, expect, it } from 'vitest';
import { evaluateDocsImpact } from '../../scripts/check-docs-impact.mjs';

describe('docs impact check', () => {
  it('passes when tools did not change', () => {
    const result = evaluateDocsImpact({
      files: ['README.md'],
      labels: [],
    });
    expect(result.ok).toBe(true);
  });

  it('fails when tools change without docs, changelog, and listings', () => {
    const result = evaluateDocsImpact({
      files: ['src/tools/echo.ts'],
      labels: [],
    });
    expect(result.ok).toBe(false);
    expect(result.message).toContain('README.md');
    expect(result.message).toContain('CHANGELOG.md');
  });

  it('passes when required surfaces are updated', () => {
    const result = evaluateDocsImpact({
      files: [
        'src/tools/echo.ts',
        'README.md',
        'CHANGELOG.md',
        'docs-site/src/content/docs/tools/echo.md',
        'server.json',
      ],
      labels: [],
    });
    expect(result.ok).toBe(true);
  });

  it('skips when the opt-out label is present', () => {
    const result = evaluateDocsImpact({
      files: ['src/config.ts'],
      labels: ['skip-docs-impact'],
    });
    expect(result.ok).toBe(true);
    expect(result.skipped).toBe(true);
  });
});
