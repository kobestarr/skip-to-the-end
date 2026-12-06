// Checks that an eval call sends Claude nothing about the person running it: no account email,
// no username, no home folder, no CLAUDE.md, no memory. Free to run: Claude Code is pointed at a
// local server that records the request and never reaches Anthropic.
//   node --test evals/isolation.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir, userInfo } from 'node:os';
import { claudeArgs, claudeEnv, evalDir } from './cli.mjs';

const claude = process.env.CLAUDE_BIN || 'claude';

function sse(res) {
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  const ev = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  ev('message_start', { message: { id: 'msg_test', type: 'message', role: 'assistant', model: 'test', content: [], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } } });
  ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
  ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: 'ok' } });
  ev('content_block_stop', { index: 0 });
  ev('message_delta', { delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 1 } });
  ev('message_stop', {});
  res.end();
}

test('an eval call sends no personal context to the model', { timeout: 120_000 }, async () => {
  const bodies = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      if (req.url.startsWith('/v1/messages') && !req.url.includes('count_tokens')) {
        bodies.push(body);
        return sse(res);
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end('{"input_tokens":1}');
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const cwd = evalDir();
  const sysFile = join(cwd, 'sys.txt');
  writeFileSync(sysFile, 'Answer concisely.');
  const env = claudeEnv({ ...process.env, ANTHROPIC_API_KEY: 'sk-test-not-real', ANTHROPIC_BASE_URL: base });
  await new Promise((resolve) => {
    execFile(claude, claudeArgs({ model: 'claude-sonnet-5-5', sysFile, question: 'What is a CRM?' }),
      { cwd, env, timeout: 90_000 }, () => resolve());
  });
  server.close();

  assert.ok(bodies.length > 0, 'Claude Code made no request to the local server');
  const sent = bodies.join('\n');
  assert.ok(sent.includes('Answer concisely.'), 'the system prompt file was not sent');
  assert.ok(sent.includes('What is a CRM?'), 'the question was not sent');
  for (const leak of ['userEmail', "user's email address", homedir(), userInfo().username]) {
    assert.ok(!sent.toLowerCase().includes(leak.toLowerCase()), `request contains "${leak}"`);
  }
});
