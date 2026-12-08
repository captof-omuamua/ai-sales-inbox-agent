const test = require('node:test'); const assert = require('node:assert/strict'); const Dg = require('../src/digest');
test('counts and digest rendering escape html and list hot leads with links', () => {
  const counts = Dg.countByCategory({ interested: ['a', 'b'], question: 3, bogus: 9 });
  assert.equal(counts.interested, 2); assert.equal(counts.question, 3); assert.equal(counts.bounce, 0); assert.equal(counts.bogus, undefined);
  const d = Dg.buildDigest({ date: '2026-06-03', counts, needsHuman: 1, hot: [{ name: 'Ann <b>', email: 'a@x.com', company: 'Acme', summary: 'Wants demo', link: Dg.hubspotContactLink('123', '9'), thread: Dg.gmailThreadLink('T1') }] });
  assert.match(d.subject, /5 replies, 1 hot/); assert.match(d.text, /interested\s+2/); assert.match(d.html, /Ann &lt;b&gt;/); assert.match(d.html, /record\/0-1\/9/); assert.match(d.html, /#inbox\/T1/);
  assert.equal(Dg.hubspotContactLink(null, '9'), null);
});
test('empty digest says so', () => assert.match(Dg.buildDigest({ date: 'd', counts: Dg.emptyCounts(), hot: [] }).text, /none in the last 24 hours/));
