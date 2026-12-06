// Runs every prompt through Claude Code in four arms and writes evals/results/<date>.json.
// Method copied from Caveman's evals/llm_run.py so the numbers compare like for like:
//   baseline  no system prompt (Claude Code's normal behaviour)
//   terse     system prompt "Answer concisely."            <- the control
//   caveman   "Answer concisely.\n\n" + Caveman SKILL.md
//   skip      "Answer concisely.\n\n" + Skip to the End SKILL.md
// Each call runs Claude Code with --bare and no tools (see cli.mjs): no login, account email, CLAUDE.md,
// memory, hooks, plugins or MCP servers reach the model. Needs ANTHROPIC_API_KEY. isolation.test.mjs checks it.
// Note: --system-prompt-file replaces Claude Code's default system prompt, so baseline differs from the
// other arms by more than the skill. terse vs caveman vs skip is like for like; that is the fair comparison.
// Usage: node evals/run.mjs [--model claude-sonnet-5-5] [--only vat,api] [--arms skip]
//   --arms reruns only those arms and merges them into the existing results file for the same date and model.
//   --arms none makes no calls and rescores the saved answers against the current fact lists.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { countWords, checkFacts, summarise } from './measure.mjs';
import { claudeArgs, claudeEnv, evalDir } from './cli.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (name, dflt) => (args.includes(name) ? args[args.indexOf(name) + 1] : dflt);
const model = flag('--model', 'claude-sonnet-5-5');
const only = flag('--only', '')?.split(',').filter(Boolean);
const onlyArms = flag('--arms', '')?.split(',').filter(Boolean);
const claude = process.env.CLAUDE_BIN || 'claude';

const { prompts } = JSON.parse(readFileSync(join(here, 'prompts.json'), 'utf8'));
const work = evalDir();
const env = onlyArms?.includes('none') ? process.env : claudeEnv();
const sys = (name, text) => { const f = join(work, `${name}.txt`); writeFileSync(f, text); return f; };
const terse = 'Answer concisely.';
const arms = [
  ['baseline', null],
  ['terse', sys('terse', terse)],
  ['caveman', sys('caveman', `${terse}\n\n${readFileSync(join(here, 'caveman-SKILL.md'), 'utf8')}`)],
  ['skip', sys('skip', `${terse}\n\n${readFileSync(join(here, '..', 'SKILL.md'), 'utf8')}`)],
];

const date = new Date().toISOString().slice(0, 10);
const file = join(here, 'results', `${date}-${model}.json`);
const factsFor = Object.fromEntries(prompts.map((p) => [p.id, p.facts]));
// With --arms, keep the other arms' saved answers and rerun only the named ones.
let rows = onlyArms?.length && existsSync(file)
  ? JSON.parse(readFileSync(file, 'utf8')).rows.filter((r) => !onlyArms.includes(r.arm))
  : [];
for (const p of prompts.filter((p) => !only?.length || only.includes(p.id))) {
  for (const [arm, sysFile] of arms.filter(([a]) => !onlyArms?.length || onlyArms.includes(a))) {
    const cmd = claudeArgs({ model, sysFile, question: p.q });
    const out = JSON.parse(execFileSync(claude, cmd, { cwd: work, env, encoding: 'utf8', timeout: 300_000 }));
    const text = out.result ?? '';
    const facts = checkFacts(text, p.facts);
    rows.push({ id: p.id, arm, words: countWords(text), outputTokens: out.usage?.output_tokens ?? null, text });
    console.log(`${p.id.padEnd(10)} ${arm.padEnd(8)} ${String(countWords(text)).padStart(4)} words${facts.pass ? '' : `  MISSING ${facts.missing.join(', ')}`}`);
  }
}

// Score every row against the current fact lists, so saved answers and new ones are checked the same way.
rows = rows.map((r) => {
  const f = checkFacts(r.text, factsFor[r.id] ?? []);
  return { ...r, checked: (factsFor[r.id] ?? []).length > 0, factsPass: f.pass, missing: f.missing };
});
const summary = summarise(rows, 'terse');
writeFileSync(file, JSON.stringify({ date, model, claudeVersion: execFileSync(claude, ['--version'], { encoding: 'utf8' }).trim(), summary, rows }, null, 2));
console.log('\n', summary, '\nSaved', file);
