export function hasPlaceholder(value: unknown): boolean;
export function changelogHasVersion(changelog: string, version: string): boolean;
export function evaluateReleaseMetadata(input: {
  tagVersion?: string;
  manifest: {
    name: string;
    version: string;
    description?: string;
    keywords?: string[];
    homepage?: string;
    repository?: string | { url?: string };
    mcpName?: string;
    private?: boolean;
  };
  server: {
    name?: string;
    version?: string;
    description?: string;
    packages?: Array<{ registryType?: string; identifier?: string; version?: string }>;
  };
  changelog: string;
  allowPlaceholders?: boolean;
}): string[];
