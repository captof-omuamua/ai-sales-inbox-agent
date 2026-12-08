const test = require('node:test'); const assert = require('node:assert/strict');
const S = require('../src/slots');
const NOW = '2026-06-02T14:00:00Z'; // Tue 10:00 in New York

test('timezone conversion handles DST', () => {
  assert.equal(new Date(S.zonedToUtcMs(2026, 6, 3, 9, 0, 'America/New_York')).toISOString(), '2026-06-03T13:00:00.000Z');
  assert.equal(new Date(S.zonedToUtcMs(2026, 1, 15, 9, 0, 'America/New_York')).toISOString(), '2026-01-15T14:00:00.000Z');
  assert.equal(new Date(S.zonedToUtcMs(2026, 3, 29, 10, 0, 'Europe/Berlin')).toISOString(), '2026-03-29T08:00:00.000Z'); // CEST starts that day
});
test('empty calendar: 3 slots on 3 different weekdays, honours 24h notice', () => {
  const s = S.pickSlots([], { now: NOW, tz: 'America/New_York' });
  assert.equal(s.length, 3);
  const days = s.map((x) => x.start.slice(0, 10));
  assert.equal(new Set(days).size, 3);
  for (const x of s) assert.ok(Date.parse(x.start) >= Date.parse(NOW) + 24 * 3600000);
  assert.match(s[0].label, /Wednesday, June 3/);
});
test('busy blocks are avoided and slots never fall in lunch or weekends', () => {
  const busy = [{ start: '2026-06-03T13:00:00Z', end: '2026-06-03T21:00:00Z' }]; // all Wed 9-17 NY
  const s = S.pickSlots(busy, { now: NOW, tz: 'America/New_York' });
  assert.ok(!s.some((x) => x.start.startsWith('2026-06-03')));
  for (const x of s) { const lp = S.localParts(Date.parse(x.start), 'America/New_York'); assert.ok(!['Sat', 'Sun'].includes(lp.wd)); assert.ok(lp.h >= 9 && lp.h < 17 && !(lp.h === 12)); }
});
test('partial busy blocks only remove overlapping slots', () => {
  const busy = [{ start: '2026-06-03T13:00:00Z', end: '2026-06-03T14:00:00Z' }]; // Wed 9-10 NY
  const s = S.pickSlots(busy, { now: NOW, tz: 'America/New_York', count: 1 });
  assert.equal(s[0].start, '2026-06-03T14:00:00.000Z'); // 10:00 NY, the first free
});
test('fully booked horizon returns fewer than requested, not an error', () => {
  const busy = [{ start: '2026-06-02T00:00:00Z', end: '2026-07-30T00:00:00Z' }];
  assert.deepEqual(S.pickSlots(busy, { now: NOW, tz: 'UTC' }), []);
});
test('weekend start rolls to Monday', () => {
  const s = S.pickSlots([], { now: '2026-06-06T10:00:00Z', tz: 'UTC', minNoticeHours: 0, count: 1 }); // Saturday
  assert.equal(s[0].start, '2026-06-08T09:00:00.000Z');
});
test('label format and window', () => {
  assert.equal(S.formatSlot(Date.parse('2026-06-03T14:30:00Z'), 'America/New_York', 30), 'Wednesday, June 3, 10:30 AM - 11:00 AM EDT');
  const w = S.freeBusyWindow(Date.parse(NOW), 10); assert.equal(w.timeMin, '2026-06-02T14:00:00.000Z'); assert.equal(w.timeMax, '2026-06-13T14:00:00.000Z');
});
