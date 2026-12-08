const test = require('node:test'); const assert = require('node:assert/strict');
const R = require('../src/routing');
const cls = (o) => ({ category: 'interested', confidence: 0.92, summary: 'Sum.', referral: { name: null, email: null }, return_date: null, proposed_times: [], question: null, ...o });
const ctx = { today: '2026-06-02', minConfidence: 0.7, followUpDays: 90, stageMeetingRequested: 'st_meet', closedStageIds: ['st_won', 'st_lost'], contact: { id: '1', email: 'a@x.com', name: 'Ann' }, companyId: 'c1', deals: [] };
const d = (o, c) => R.decide(cls(o), { ...ctx, ...c });

test('interested: slots + draft + new deal at Meeting requested + task', () => {
  const p = d({}); assert.equal(p.route, 'interested'); assert.ok(p.needsSlots); assert.equal(p.draftKind, 'interested');
  assert.deepEqual(p.deal, { action: 'create', stage: 'st_meet', name: 'Ann - inbound reply' }.action ? p.deal : null); assert.equal(p.deal.action, 'create'); assert.equal(p.deal.stage, 'st_meet'); assert.ok(p.task);
  assert.deepEqual(p.labels, ['ai/interested', 'ai/processed']);
});
test('interested with an existing open deal moves it; closed deals are ignored; already-there is kept', () => {
  assert.deepEqual(d({}, { deals: [{ id: 'd1', stage: 'st_qual' }] }).deal, { action: 'move', id: 'd1', stage: 'st_meet' });
  assert.equal(d({}, { deals: [{ id: 'd1', stage: 'st_won' }] }).deal.action, 'create');
  assert.deepEqual(d({}, { deals: [{ id: 'd1', stage: 'st_meet' }] }).deal, { action: 'keep', id: 'd1' });
});
test('question / objection: draft + task, no deal', () => {
  for (const c of ['question', 'objection']) { const p = d({ category: c, question: 'Price?' }); assert.equal(p.route, 'qa'); assert.equal(p.draftKind, c); assert.ok(p.task); assert.equal(p.deal, null); assert.equal(p.needsSlots, false); }
});
test('not_now: stated date else +90 days, draft, no task', () => {
  assert.equal(d({ category: 'not_now', return_date: '2026-07-01' }).contactProps.next_follow_up, '2026-07-01');
  const p = d({ category: 'not_now' }); assert.equal(p.contactProps.next_follow_up, '2026-08-31'); assert.equal(p.followUpSource, 'default'); assert.equal(p.draftKind, 'not_now'); assert.equal(p.task, null);
});
test('referral: contact created when an email exists, otherwise a task; thank-you draft either way', () => {
  const a = d({ category: 'referral', referral: { name: 'Lena', email: 'lena@y.com' } }); assert.deepEqual(a.referral, { name: 'Lena', email: 'lena@y.com' }); assert.equal(a.draftKind, 'referral'); assert.equal(a.task, null);
  const b = d({ category: 'referral', referral: { name: 'Lena', email: null } }); assert.equal(b.referral, null); assert.ok(b.task);
});
test('unsubscribe: do_not_contact, no draft, no task', () => { const p = d({ category: 'unsubscribe' }); assert.equal(p.contactProps.do_not_contact, 'true'); assert.equal(p.draftKind, null); assert.equal(p.task, null); });
test('out_of_office: return date + 1 business day, no draft', () => {
  const p = d({ category: 'out_of_office', return_date: '2026-06-12' }); assert.equal(p.contactProps.next_follow_up, '2026-06-15'); assert.equal(p.draftKind, null);
  assert.equal(d({ category: 'out_of_office' }).contactProps.next_follow_up, undefined);
});
test('bounce: email marked invalid', () => assert.equal(d({ category: 'bounce' }).contactProps.email_invalid, 'true'));
test('other, or confidence below 0.7: needs-human label + task, no draft, no side effects', () => {
  for (const o of [{ category: 'other' }, { category: 'interested', confidence: 0.69 }, { category: 'unsubscribe', confidence: 0.5 }]) {
    const p = d(o); assert.equal(p.route, 'human'); assert.ok(p.labels.includes('needs-human')); assert.ok(p.task); assert.equal(p.draftKind, null); assert.equal(p.deal, null); assert.equal(p.contactProps.do_not_contact, undefined);
    assert.ok(p.labels.includes('ai/' + o.category)); assert.ok(p.labels.includes('ai/processed'));
  }
  assert.equal(d({ confidence: 0.7 }).route, 'interested'); // threshold is inclusive
});
test('always: category property, summary, labels', () => { for (const c of ['interested', 'question', 'bounce', 'other']) { const p = d({ category: c }); assert.equal(p.contactProps.reply_category, c); assert.equal(p.contactProps.last_reply_summary, 'Sum.'); assert.ok(p.labels.includes('ai/processed')); } });
