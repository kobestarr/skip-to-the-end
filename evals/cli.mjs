// How each eval call is made. Kept apart from run.mjs so isolation.test.mjs checks the same command.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// A fresh empty folder for the call to run in.
export const evalDir = () => mkdtempSync(join(tmpdir(), 'skip-eval-'));

// --bare: no login (a claude.ai login adds the account email to every call), no CLAUDE.md, no memory,
// no hooks. --tools "": the answers are plain text, so no tool definitions go in with the question.
export function claudeArgs({ model, sysFile, question }) {
  const cmd = ['-p', '--bare', '--tools', '', '--setting-sources', 'project', '--strict-mcp-config',
    '--disable-slash-commands', '--no-session-persistence', '--output-format', 'json', '--model', model];
  if (sysFile) cmd.push('--system-prompt-file', sysFile);
  cmd.push(question);
  return cmd;
}

// --bare only signs in with an API key, never a claude.ai login.
export function claudeEnv(env = process.env) {
  if (!env.ANTHROPIC_API_KEY) throw new Error('Set ANTHROPIC_API_KEY. The eval runs Claude Code with --bare so no account details reach the model, and --bare signs in with an API key only.');
  return env;
}
