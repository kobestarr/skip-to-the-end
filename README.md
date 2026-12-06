# Skip to the End

A Claude skill that makes Claude get to the point. It is a fork of [Caveman](https://github.com/JuliusBrussee/caveman) that writes in normal, complete sentences instead of caveman grunts. The answer comes first, there's no warm-up and no recap, and every number, name and "not" stays in.

Say "skip to the end" after a long answer and you get just the conclusion.

The name comes from Tim Bisley in Spaced.

![Tim Bisley in Spaced saying "Skip to the end"](https://substack-post-media.s3.amazonaws.com/public/images/c2239b90-5030-4c4d-a1b0-2f4571476db4_480x320.gif)

## Install

**Claude Code:** clone it into your skills folder, then start a new session.

```
git clone https://github.com/kobestarr/skip-to-the-end ~/.claude/skills/skip-to-the-end
```

If you've already downloaded the folder, `cp -R skip-to-the-end ~/.claude/skills/` does the same job.

**Claude desktop or web app:** download `skip-to-the-end.zip` from the [latest release](https://github.com/kobestarr/skip-to-the-end/releases/latest), then go to Customize > Skills > + > Upload a skill and pick the zip. Code execution has to be on. If you'd rather zip it yourself, the zip must contain a folder called `skip-to-the-end`.

## Use

Type `/skip-to-the-end`, or say "get to the point" or "shorter answers". It stays on until you say "stop skipping" or "normal mode".

## What people said about Caveman, and what changes here

Caveman's a great idea and plenty of people love it. But I read through its GitHub issues, the Hacker News threads and the independent benchmarks, and these are the complaints Skip to the End was built around, in the words people used (checked against each source on 6 Dec 2026).

| What people said | What Skip to the End does |
|---|---|
| "I'd rather not get used to AI jive-talk to get stuff done." ([Hacker News](https://news.ycombinator.com/item?id=47652814)) | It writes normal, complete sentences, with the articles and grammar left in. The answers get shorter because the warm-up, the recap and the repeats go, so it still reads like a person wrote it. |
| "So, it's only worth using if you just like this response style" ([Hacker News](https://news.ycombinator.com/item?id=47648626)) | There's no new style to get used to. It reads like normal Claude, only shorter. |
| "did not fetch the ANTHROPIC_BASE_URL from config and overwritten it with its own" ([#1247](https://github.com/JuliusBrussee/caveman/issues/1247)) and "The same task cost about 2.5x the plain CLI." ([#1361](https://github.com/JuliusBrussee/caveman/issues/1361)). Caveman fixed both within a day or two. | It's one SKILL.md file. There's no installer, CLI, proxy or hook, so it never touches your settings, and you remove it by deleting the folder. |
| The per-turn mode reminder "costs tokens every turn" ([#1468](https://github.com/JuliusBrussee/caveman/issues/1468), since closed), and a hook adds "confident-sounding but unverified" file guesses to prompts ([#1607](https://github.com/JuliusBrussee/caveman/issues/1607), still open) | No hooks, so nothing gets added to your prompts. |
| "I'm in ultracave mode, but PR descriptions are persisted outside chat…", so "mode chatter leaked into a persisted artifact" ([#1093](https://github.com/JuliusBrussee/caveman/issues/1093#issuecomment-6363406881)) | There's one mode and no ultra or megacave levels. It never announces itself, and anything saved outside the chat (code, comments, commit messages, documents, emails) is written in its normal style. |

Two of the old complaints Caveman has already fixed, and Skip to the End keeps the same fixes. One is "When caveman edit code, caveman remove verbose comments" ([#278](https://github.com/JuliusBrussee/caveman/issues/278)). Both skills now say never to delete a comment you weren't asked to change. The other is "the model runs long multi-tool sequences without any user-facing text" ([#1127](https://github.com/JuliusBrussee/caveman/issues/1127)). Caveman dropped the rule that caused it, and Skip to the End asks for a one-line progress update every few minutes on long jobs.

The early savings complaint was "Advertised saving: 65%. Measured saving: 8.5%." ([JetBrains](https://blog.jetbrains.com/ai/2026/07/speak-to-ai-agents-like-cavemen-tosave-tokens/), on 86 coding tasks). Caveman's own README now measures its voice against "Answer concisely." too. I don't claim a cost saving for Skip to the End. I measured words per answer against "Answer concisely.", and everything's in `evals/` so you can run it yourself.

What it doesn't fix:

- "The skill itself isn't free, though. It costs ~1–1.5k input tokens a turn" ([#1631](https://github.com/JuliusBrussee/caveman/issues/1631)). That's true here as well. Skip to the End's file is a little longer than Caveman's, so on a short chat it can cost more than it saves.
- "Input tokens are the bottleneck" ([Hacker News](https://news.ycombinator.com/item?id=47648086)). It only shortens what Claude writes, so on long coding sessions, where most tokens are what Claude reads, the saving is small.
- "Claude seems answer less good. We have more misunderstandings." ([Hacker News](https://news.ycombinator.com/item?id=47647930)). Full sentences should help with that, but the blind check below is mixed. Skip made 1 serious mistake to Caveman's 3, and it left out more small details (8 small gaps to Caveman's 2).
- "Replies are still full prose from the first response on" ([#1318](https://github.com/JuliusBrussee/caveman/issues/1318), Caveman not sticking on newer models). I haven't tested yet whether Skip to the End stays on through a long session.

## Test it yourself

Ask Claude the same question twice, once normally and once after `/skip-to-the-end`, and count the words.

The repeatable test is in `evals/`. It asks 14 business questions four ways (normal Claude, "Answer concisely.", Caveman, Skip to the End), counts the words in every answer, and checks that four answers with known facts kept them:

```
node --test evals/measure.test.mjs evals/isolation.test.mjs   # the maths, and a check that nothing personal reaches the model
ANTHROPIC_API_KEY=... node evals/run.mjs                      # the real run, about 56 Claude calls
```

The run needs an API key because each call uses Claude Code's `--bare` mode with no tools. That keeps your login, account email, CLAUDE.md, memory and hooks out of the answers. `isolation.test.mjs` checks it for free: it points Claude Code at a local server, records exactly what would be sent, and fails if your username, home folder or account email is in it.

Results are saved in `evals/results/`.

## Results (6 Dec 2026, Claude Sonnet 5.5, Claude Code 2.1.332, one answer per question)

These runs were made before the `--bare` fix, signed in with a claude.ai login. So every arm also had the account email and Claude Code's tool list in its context. It was the same for all four arms, so the comparison holds, but I'll rerun them on the clean setup and update this table.

| Arm | Average words | vs "Answer concisely." (fair test) | vs normal Claude | Fact checks kept |
|---|---|---|---|---|
| Normal Claude | 335 | 46% more | n/a | 7/7 |
| "Answer concisely." | 229 | n/a | 32% fewer | 7/7 |
| Caveman (v5.1.0 skill) | 190 | 17% fewer | 43% fewer | 7/7 |
| Skip to the End | 160 | 30% fewer | 52% fewer | 7/7 |

How to read it:
- **The fair comparison is against "Answer concisely."** That's how Caveman measures itself. The arms pass the skill with `--system-prompt-file`, which replaces Claude Code's normal system prompt, so "normal Claude" differs from the other arms by more than the skill.
- **Facts are checked on 7 of the 14 questions** (vat, records, redirect, net30, api, soletrader, invoice). The other 7 measure length only. The invoice check first looked only for "small claims" or "court", and the Skip answer said "start a money claim (Money Claim Online)" instead, so "money claim" was added to the check after the run.
- **Some of the saving can be lost detail, not only lost waffle.** The first version's VAT answer dropped "check GOV.UK" and when registration takes effect. The caveat rule was added after that; this run's VAT answer keeps both.
- **Caveman is built for coding**, and these are business questions that Skip to the End's examples are written for, so this favours Skip.
- **One answer per question**, so treat this as a first reading, not a benchmark. In this run Skip to the End was never longer than "Answer concisely."; in the previous run it was longer on 1 question (sole trader vs limited company: 254 vs 234 words).
- **Versions:** v1 (no caveat rule) averaged 154 words. v2 (caveat rule) averaged 160. v3, the current file, adds "say so if you're not sure of a figure", "never delete existing comments" and "progress updates on long jobs", and also averaged 160. Older answers are in git history.

## Blind accuracy check (v2 answers)

A separate grader compared every shorter answer with normal Claude's, without knowing which arm wrote which, and marked each one: as accurate, small gap, or serious mistake (an error or gap that would make a business owner act wrongly). Files: `evals/results/2026-12-06-blind-*-v2.*`.

| Arm | As accurate | Small gap | Serious mistake |
|---|---|---|---|
| "Answer concisely." | 9 | 4 | 1 (backup) |
| Caveman | 9 | 2 | 3 (records, skill, invoice) |
| Skip to the End v2 | 5 | 8 | 1 (records) |

Skip's shorter answers left out more small things. One answer (Skip's follow-up email) signed off with the first name of the person running the test, picked up from the account email. That name is replaced with `[name]` in the files, and it's what led to the `--bare` fix above. One of Caveman's three serious mistakes is down to the test: its answer said "the caveman skill active in this session" because the skill text sits in the system prompt. The v3 "not sure of a figure" rule was added after Skip's records answer invented a 10-year rule. v3 has not been blind-graded. Its records answer now flags itself as from memory and says to check gov.uk, but it still gives 10 years for some cases.

## Licence

Apache-2.0, the same as Caveman. See `LICENSE` and `NOTICE` for what was changed. This is not Caveman and is not endorsed by its author.
