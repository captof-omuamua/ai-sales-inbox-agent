const test = require('node:test'); const assert = require('node:assert/strict');
const { validateClassification, parseJsonLoose, validateDraft, validateOpener, isRealDate } = require('../src/schema');
const good = { category: 'interested', confidence: 0.9, summary: 'Wants a call Thursday.', referral: { name: null, email: null }, return_date: null, proposed_times: ['2026-06-04T14:00'], question: null };

test('accepts a valid classification and normalises it', () => {
  const r = validateClassification({ ...good, referral: { name: ' Ana ', email: 'ANA@Example.com' } });
  assert.equal(r.ok, true); assert.equal(r.value.referral.email, 'ana@example.com'); assert.equal(r.value.referral.name, 'Ana');
});
test('rejects unknown category, bad confidence, missing summary', () => {
  assert.equal(validateClassification({ ...good, category: 'maybe' }).ok, false);
  assert.equal(validateClassification({ ...good, confidence: 1.4 }).ok, false);
  assert.equal(validateClassification({ ...good, confidence: '0.9' }).ok, false);
  assert.equal(validateClassification({ ...good, summary: '' }).ok, false);
});
test('rejects extra keys and malformed referral/date/times', () => {
  assert.match(validateClassification({ ...good, foo: 1 }).errors.join(), /unexpected key/);
  assert.equal(validateClassification({ ...good, referral: { name: 'x', email: 'nope' } }).ok, false);
  assert.equal(validateClassification({ ...good, return_date: '14 June' }).ok, false);
  assert.equal(validateClassification({ ...good, return_date: '2026-02-30' }).ok, false);
  assert.equal(validateClassification({ ...good, proposed_times: ['Thursday'] }).ok, false);
});
test('missing optional fields are tolerated and defaulted', () => {
  const { referral, return_date, proposed_times, question, ...min } = good;
  const r = validateClassification(min); assert.equal(r.ok, true); assert.deepEqual(r.value.proposed_times, []); assert.equal(r.value.referral.email, null);
});
test('non-object input fails cleanly', () => { for (const x of [null, [], 'x', 5]) assert.equal(validateClassification(x).ok, false); });
test('parseJsonLoose handles fences, prose and bad text', () => {
  assert.deepEqual(parseJsonLoose('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(parseJsonLoose('Sure! Here you go: {"a":2} hope that helps'), { a: 2 });
  assert.throws(() => parseJsonLoose('no json here'));
});
test('isRealDate', () => { assert.ok(isRealDate('2026-06-14')); assert.ok(!isRealDate('2026-13-01')); assert.ok(!isRealDate('2026-6-1')); });
test('validateDraft and validateOpener', () => {
  assert.equal(validateDraft({ body: 'Hi Sam, thanks for your reply, here is more.', confirm_needed: false }).ok, true);
  assert.equal(validateDraft({ body: 'short' }).ok, false);
  assert.equal(validateOpener({ opener: 'x', angle: 'y', confidence: 0.5, evidence_quote: 'z' }).ok, true);
  assert.equal(validateOpener({ opener: '', angle: 'y', confidence: 0.5, evidence_quote: 'z' }).ok, false);
});
