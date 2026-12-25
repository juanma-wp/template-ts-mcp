#!/usr/bin/env node

const MARKER = '<!-- pr-explainer -->';
const MAX_DIFF_CHARS = 60_000;

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing ${name}`);
  }
  return value;
}

async function github(pathname, options = {}) {
  const response = await fetch(`https://api.github.com${pathname}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${required('GITHUB_TOKEN')}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new Error(`GitHub API ${pathname} failed: ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  return response.text();
}

async function loadDiff(repo, pullNumber) {
  const diff = await github(`/repos/${repo}/pulls/${pullNumber}`, {
    headers: { Accept: 'application/vnd.github.diff' },
  });
  return typeof diff === 'string' ? diff : '';
}

async function explain(diff, title) {
  const apiKey = required('PR_EXPLAINER_API_KEY');
  const baseUrl = (process.env.PR_EXPLAINER_BASE_URL ?? 'https://api.openai.com/v1').replace(
    /\/$/,
    '',
  );
  const model = process.env.PR_EXPLAINER_MODEL ?? 'gpt-4.1-mini';
  const clipped =
    diff.length > MAX_DIFF_CHARS ? `${diff.slice(0, MAX_DIFF_CHARS)}\n\n[diff truncated]` : diff;

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content:
            'Write an English walkthrough of a pull request for a human owner who did not write the code. Use these headings exactly: Summary, Reading order, Notable changes, Risks. Be concrete. Do not invent files that are not in the diff.',
        },
        {
          role: 'user',
          content: `PR title: ${title}\n\nDiff:\n${clipped}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`LLM API failed: ${response.status}`);
  }

  const payload = await response.json();
  const text = payload?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || text.trim() === '') {
    throw new Error('LLM API returned an empty walkthrough');
  }
  return text.trim();
}

async function upsertComment(repo, pullNumber, body) {
  const comments = await github(`/repos/${repo}/issues/${pullNumber}/comments?per_page=100`);
  const existing = Array.isArray(comments)
    ? comments.find((comment) => typeof comment.body === 'string' && comment.body.includes(MARKER))
    : undefined;

  if (existing) {
    await github(`/repos/${repo}/issues/comments/${existing.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ body }),
    });
    return;
  }

  await github(`/repos/${repo}/issues/${pullNumber}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
}

async function main() {
  if (!process.env.PR_EXPLAINER_API_KEY?.trim()) {
    console.log('Skipping PR explainer: PR_EXPLAINER_API_KEY is not set.');
    return;
  }

  const repo = required('GITHUB_REPOSITORY');
  const pullNumber = required('PR_NUMBER');
  const title = process.env.PR_TITLE ?? '';
  const diff = await loadDiff(repo, pullNumber);
  const walkthrough = await explain(diff, title);
  const body = `${MARKER}\n## PR walkthrough\n\n${walkthrough}\n`;
  await upsertComment(repo, pullNumber, body);
  console.log('Updated the PR walkthrough comment.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
