import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { afterEach, describe, expect, it } from 'vitest';

interface ConnectedClient {
  client: Client;
  close: () => Promise<void>;
}

function definedEnv(source: NodeJS.ProcessEnv): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined) {
      env[key] = value;
    }
  }
  return env;
}

async function connectServer(env: Record<string, string> = {}): Promise<ConnectedClient> {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(process.cwd(), 'dist', 'cli.js')],
    env: {
      ...definedEnv(process.env),
      ...env,
    },
    stderr: 'pipe',
  });

  const client = new Client({ name: 'template-integration-test', version: '0.0.0' });
  await client.connect(transport);

  return {
    client,
    close: async () => {
      await client.close();
    },
  };
}

function textFromResult(result: unknown): string {
  if (typeof result !== 'object' || result === null || !('content' in result)) {
    return '';
  }

  const content = result.content;
  if (!Array.isArray(content)) {
    return '';
  }

  const first: unknown = content[0];
  if (
    typeof first === 'object' &&
    first !== null &&
    'text' in first &&
    typeof first.text === 'string'
  ) {
    return first.text;
  }

  return '';
}

describe('stdio MCP server', () => {
  let connection: ConnectedClient | undefined;

  afterEach(async () => {
    if (connection) {
      await connection.close();
      connection = undefined;
    }
  });

  it('lists tools and echoes a valid message', async () => {
    connection = await connectServer();
    const tools = await connection.client.listTools();
    const names = tools.tools.map((tool) => tool.name).sort();

    expect(names).toEqual(['echo', 'read_text_file']);
    const echoTool = tools.tools.find((tool) => tool.name === 'echo');
    expect(echoTool?.inputSchema).toMatchObject({ additionalProperties: false });

    const result = await connection.client.callTool({
      name: 'echo',
      arguments: { message: 'ping' },
    });

    expect(result.isError).not.toBe(true);
    expect(textFromResult(result)).toBe('ping');
  });

  it('rejects invalid echo input', async () => {
    connection = await connectServer();
    const result = await connection.client.callTool({
      name: 'echo',
      arguments: { message: '' },
    });

    expect(result.isError).toBe(true);
  });

  it('reads a file through the MCP client and blocks traversal', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'mcp-int-'));
    await writeFile(path.join(root, 'hello.txt'), 'from disk', 'utf8');
    connection = await connectServer({ MCP_ALLOWED_ROOT: root });

    const ok = await connection.client.callTool({
      name: 'read_text_file',
      arguments: { path: 'hello.txt' },
    });
    expect(ok.isError).not.toBe(true);
    expect(textFromResult(ok)).toContain('from disk');

    const blocked = await connection.client.callTool({
      name: 'read_text_file',
      arguments: { path: '../hello.txt' },
    });
    expect(blocked.isError).toBe(true);
  });
});
