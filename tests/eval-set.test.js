const test = require('node:test');
const assert = require('node:assert/strict');
const { validate, loadRows, CATEGORIES } = require('../eval/validate_replies');

const rows = loadRows();
const tagged = (t) => rows.filter((r) => r.tags.includes(t));

test('eval set passes structural validation', () => {
  const { errors } = validate(rows);
  assert.deepEqual(errors, []);
});
test('size, ids and emails', () => {
  assert.ok(rows.length >= 200);
  assert.equal(new Set(rows.map((r) => r.id)).size, rows.length);
  assert.equal(new Set(rows.map((r) => r.from_email.toLowerCase())).size, rows.length);
});
test('all 9 categories present with a sensible floor', () => {
  for (const c of CATEGORIES) assert.ok(rows.filter((r) => r.gold.category === c).length >= 10, c);
});
test('at least 10 non-English rows tagged', () => {
  assert.ok(rows.filter((r) => r.lang !== 'en').length >= 10);
  for (const r of rows.filter((r) => r.lang !== 'en')) assert.ok(r.tags.includes('non-english'), r.id);
});
test('at least 14 ambiguous rows with different alt_category', () => {
  const amb = rows.filter((r) => r.ambiguous);
  assert.ok(amb.length >= 14);
  for (const r of amb) assert.notEqual(r.alt_category, r.gold.category);
});
test('e2e subset is 40 rows, unambiguous, at most 2 non-English, category spread', () => {
  const e2e = tagged('e2e');
  assert.equal(e2e.length, 40);
  assert.ok(e2e.every((r) => !r.ambiguous));
  assert.ok(e2e.filter((r) => r.lang !== 'en').length <= 2);
  for (const c of CATEGORIES) assert.ok(e2e.filter((r) => r.gold.category === c).length >= (['bounce', 'other'].includes(c) ? 2 : 3), c);
});
test('referral emails are syntactically valid or null', () => {
  for (const r of rows.filter((r) => r.gold.referral && r.gold.referral.email)) assert.match(r.gold.referral.email, /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/);
});
test('hard negatives are present (>=3 each)', () => {
  const hn = rows.filter((r) => r.tags.includes('hard-negative'));
  const count = (f) => hn.filter(f).length;
  assert.ok(count((r) => r.tags.includes('polite') && r.gold.category === 'unsubscribe') >= 3, 'polite unsubscribe');
  assert.ok(count((r) => r.tags.includes('ooo-with-referral') && r.gold.category === 'out_of_office') >= 3, 'ooo with referral');
  assert.ok(count((r) => /\bQ3\b/.test(r.body) && r.gold.category === 'not_now' && r.gold.return_date === '2026-07-01') >= 3, 'Q3 not_now');
  assert.ok(count((r) => /14th/.test(r.body) && r.gold.return_date === '2026-06-14') >= 3, '14th OOO');
  assert.ok(count((r) => r.tags.includes('ndr') && r.gold.category === 'bounce') >= 3, 'NDR');
  assert.ok(count((r) => (r.tags.includes('auto-ack') || r.tags.includes('no-date')) && r.gold.category === 'out_of_office') >= 3, 'auto-replies');
  assert.ok(count((r) => r.tags.includes('angry') && r.gold.category === 'unsubscribe') >= 3, 'angry unsubscribe');
});
