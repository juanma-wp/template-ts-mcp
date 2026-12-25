export const MARKER: string;
export const EXPLAIN_LABEL: string;
export const MAX_DIFF_CHARS: number;
export const MAINTAINER_PERMISSIONS: Set<string>;

export class SkipExplainer extends Error {
  constructor(message: string);
}

export function isDependabotLogin(login: string | undefined): boolean;
export function isMaintainerPermission(permission: string): boolean;
export function clipDiff(diff: string): string;
export function skipReason(env: Record<string, string | undefined>): string | null;
export function buildSystemPrompt(): string;
export function buildUserPrompt(title: string, diff: string): string;
export function buildCommentBody(walkthrough: string): string;
export function assertForkTrigger(
  env: Record<string, string | undefined>,
  loadPermission: (repo: string, actor: string) => Promise<string>,
): Promise<void>;
export function main(env?: Record<string, string | undefined>): Promise<void>;
