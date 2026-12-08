const test = require('node:test'); const assert = require('node:assert/strict');
const { rulesClassify } = require('../src/rules'); const { parseDateText } = require('../src/dates'); const { validateClassification } = require('../src/schema');
const m = (o) => ({ from: { email: 'a@x.com', name: 'A' }, subject: 'Re: x', body: '', headers: {}, ...o });
const c = (o) => rulesClassify(m(o), '2026-06-02', parseDateText);
test('strong signals get 0.8, weak signals stay below the 0.7 gate', () => {
  assert.deepEqual([c({ body: 'Please unsubscribe me from this list' }).category, c({ body: 'Please unsubscribe me from this list' }).confidence], ['unsubscribe', 0.8]);
  const ooo = c({ body: 'I am out of the office until the 14th with limited access to email.' }); assert.equal(ooo.category, 'out_of_office'); assert.equal(ooo.return_date, '2026-06-14');
  assert.equal(c({ from: { email: 'mailer-daemon@googlemail.com', name: 'Mail Delivery Subsystem' }, subject: 'Delivery Status Notification (Failure)', body: 'Address not found' }).category, 'bounce');
  const q = c({ body: 'How much does it cost?' }); assert.equal(q.category, 'question'); assert.ok(q.confidence < 0.7);
  assert.equal(c({ body: '???' }).category, 'question');
  assert.equal(c({ body: 'asdf' }).category, 'other');
});
test('auto-submitted header means out_of_office', () => assert.equal(c({ headers: { 'auto-submitted': 'auto-replied' }, body: 'hi' }).category, 'out_of_office'));
test('quoted thread does not trigger rules for human replies', () => assert.equal(c({ body: 'Sounds good, let\'s talk.\n\nOn Mon, 1 Jun 2026 at 10:14, Sam wrote:\n> to unsubscribe reply stop' }).category, 'interested'));
test('referral picks the other email address', () => { const r = c({ body: 'I am not the right person, please talk to Lena at lena@corp.example.com.' }); assert.equal(r.category, 'referral'); assert.equal(r.referral.email, 'lena@corp.example.com'); });
test('output always passes the schema', () => { for (const b of ['x', 'unsubscribe', 'back next week, out of office', 'pricing?', 'we use Front already']) { const r = validateClassification(c({ body: b })); assert.equal(r.ok, true, JSON.stringify(r.errors)); } });
