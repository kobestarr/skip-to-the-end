// Pure maths for the Skip to the End eval. No I/O here, so it can be tested.

// Words a viewer would count on screen. Code fence lines go; code inside them counts.
export function countWords(text) {
  return text
    .split('\n')
    .filter((line) => !line.trim().startsWith('```'))
    .join(' ')
    .split(/\s+/)
    .filter((tok) => /[\p{L}\p{N}]/u.test(tok)).length;
}

// facts: array of fact groups; a group passes when any alternative appears.
export function checkFacts(text, facts) {
  const lower = text.toLowerCase();
  const missing = facts
    .filter((alts) => !alts.some((alt) => lower.includes(alt.toLowerCase())))
    .map((alts) => alts[0]);
  return { pass: missing.length === 0, missing };
}

// rows: { arm, words, checked, factsPass }. Returns per-arm mean words, percent saved vs control,
// and facts passed out of the questions that have facts to check (unchecked ones say nothing).
export function summarise(rows, controlArm) {
  const arms = {};
  for (const r of rows) (arms[r.arm] ??= []).push(r);
  const mean = (xs) => xs.reduce((a, r) => a + r.words, 0) / xs.length;
  const control = mean(arms[controlArm]);
  const out = {};
  for (const [arm, xs] of Object.entries(arms)) {
    const m = mean(xs);
    out[arm] = {
      meanWords: Math.round(m),
      savedVsControl: Math.round((1 - m / control) * 100),
      factsPassed: `${xs.filter((r) => r.checked && r.factsPass).length}/${xs.filter((r) => r.checked).length} checked`,
    };
  }
  return out;
}
