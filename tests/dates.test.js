const test = require('node:test'); const assert = require('node:assert/strict');
const D = require('../src/dates');
const REF = '2026-06-02'; // Tuesday
const p = (t) => (D.parseDateText(t, REF) || {}).date || null;

test('business-day maths skips weekends', () => {
  assert.equal(D.addBusinessDays('2026-06-05', 1), '2026-06-08'); // Fri -> Mon
  assert.equal(D.addBusinessDays('2026-06-04', 1), '2026-06-05');
  assert.equal(D.addBusinessDays('2026-06-06', 1), '2026-06-08'); // Sat -> Mon
  assert.equal(D.addBusinessDays('2026-06-14', 1), '2026-06-15'); // Sun -> Mon
  assert.equal(D.addBusinessDays('2026-06-02', 5), '2026-06-09');
  assert.equal(D.addBusinessDays('2026-06-02', 0), '2026-06-02');
});
test('out-of-office follow-up is return date + 1 business day', () => {
  assert.equal(D.outOfOfficeFollowUp('2026-06-12'), '2026-06-15'); // Fri return -> Mon
  assert.equal(D.outOfOfficeFollowUp('2026-06-08'), '2026-06-09');
});
test('default follow-up is +90 days', () => { assert.equal(D.defaultFollowUp('2026-06-02'), '2026-08-31'); assert.equal(D.defaultFollowUp('2026-06-02', 30), '2026-07-02'); });
test('"back on the 14th" resolves to the next 14th', () => {
  assert.equal(p("I'm out of office and back on the 14th."), '2026-06-14');
  assert.equal(p('back on the 1st'), '2026-07-01'); // 1st of this month has passed
  assert.equal(p('until the 2nd'), '2026-07-02'); // same day does not count as future
  assert.equal(D.parseDateText('back on the 31st', '2026-06-02').date, '2026-07-31'); // June has 30 days
});
test('quarters', () => {
  assert.equal(p('ping me in Q3'), '2026-07-01');
  assert.equal(p('Let us talk in Q4 please'), '2026-10-01');
  assert.equal(p('come back in Q1'), '2027-01-01');
  assert.equal(p('next quarter is better'), '2026-07-01');
  assert.equal(D.parseDateText('next quarter', '2026-11-20').date, '2027-01-01');
  assert.equal(p('in the third quarter'), '2026-07-01');
});
test('explicit dates and month names', () => {
  assert.equal(p('back on 2026-06-22'), '2026-06-22');
  assert.equal(p('I return on 15 June'), '2026-06-15');
  assert.equal(p('I return on June 15th'), '2026-06-15');
  assert.equal(p('Monday 8 June'), '2026-06-08');
  assert.equal(p('in September'), '2026-09-01');
  assert.equal(p('after January'), '2027-01-01');
  assert.equal(p('on 3 March'), '2027-03-03');
});
test('relative phrases', () => {
  assert.equal(p('end of the month'), '2026-06-30');
  assert.equal(p('next week'), '2026-06-08');
  assert.equal(p('in two weeks'), '2026-06-16');
  assert.equal(p('in 3 days'), '2026-06-05');
  assert.equal(p('in six months'), '2026-12-02');
  assert.equal(p('after the new year'), '2027-01-01');
  assert.equal(p('back Monday'), '2026-06-08');
});
test('vague phrases return null on purpose', () => { assert.equal(p('later this year'), null); assert.equal(p('after summer'), null); assert.equal(p(''), null); });
