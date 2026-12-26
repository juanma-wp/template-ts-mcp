export function extractTitle(markdown: string, fallback: string): string;
export function stripFrontmatter(markdown: string): string;
export function siteSlugFromDocsPath(relativePath: string): string;
export function relativeSiteHref(fromRelativePath: string, targetSlug: string): string;
export function rewriteMarkdownLinks(
  markdown: string,
  fromRelativePath: string,
  repositoryUrl: string,
): string;
