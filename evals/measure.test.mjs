// Tests for the Skip to the End eval maths: node --test evals/measure.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countWords, checkFacts, summarise } from './measure.mjs';

test('countWords counts words, ignores markdown symbols and code fences', () => {
  assert.equal(countWords('The VAT threshold is £90,000.'), 5);
  assert.equal(countWords('**Bold** - and _italic_ words'), 4);
  assert.equal(countWords('```\nnpx skills add x\n```\nRun that.'), 6);
  assert.equal(countWords(''), 0);
});

test('checkFacts passes only when every required fact is present (case-insensitive, any alternative)', () => {
  const facts = [['90,000', '90k', '£90000'], ['12 months']];
  assert.deepEqual(checkFacts('Register once turnover passes £90,000 in any 12 months.', facts), { pass: true, missing: [] });
  assert.deepEqual(checkFacts('Register at 90K.', facts), { pass: false, missing: ['12 months'] });
  assert.deepEqual(checkFacts('anything', []), { pass: true, missing: [] });
});

test('summarise gives mean words, percent saved against the control, and facts passed out of the questions actually checked', () => {
  const rows = [
    { arm: 'terse', words: 200, checked: true, factsPass: true },
    { arm: 'terse', words: 100, checked: false, factsPass: true },
    { arm: 'skip', words: 100, checked: true, factsPass: true },
    { arm: 'skip', words: 50, checked: true, factsPass: false },
  ];
  const s = summarise(rows, 'terse');
  assert.equal(s.terse.meanWords, 150);
  assert.equal(s.skip.meanWords, 75);
  assert.equal(s.skip.savedVsControl, 50);
  assert.equal(s.terse.savedVsControl, 0);
  assert.equal(s.skip.factsPassed, '1/2 checked');
  assert.equal(s.terse.factsPassed, '1/1 checked');
});
