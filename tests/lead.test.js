const test = require('node:test'); const assert = require('node:assert/strict'); const L = require('../src/lead');
const html = `<html><head><title>Acme &amp; Co - Support automation</title><meta name="description" content="Resolve tickets 3x faster"><style>.a{}</style><script>var x="secret"</script></head>
<body><nav><a>Pricing</a><a>Login</a></nav><h1>Support that scales</h1><p>We help SaaS teams answer tickets faster.</p><p>We help SaaS teams answer tickets faster.</p><!-- hidden --><p>Trusted by 200&nbsp;teams &mdash; including startups.</p><footer>&copy; 2026 Acme</footer><form><input></form></body></html>`;
test('extractReadableText keeps content, drops chrome, decodes entities, dedupes', () => {
  const t = L.extractReadableText(html);
  assert.match(t, /^Acme & Co - Support automation\nResolve tickets 3x faster\nSupport that scales/); assert.doesNotMatch(t, /secret|Login|hidden|2026 Acme/);
  assert.equal(t.split('answer tickets faster').length - 1, 1); assert.match(t, /Trusted by 200 teams — including startups\./);
  assert.equal(L.extractReadableText('<p>' + 'a '.repeat(5000) + '</p>', 100).length, 100); assert.equal(L.extractReadableText(''), '');
});
test('robots.txt: wildcard, specific agent, longest match, allow beats tie, $ anchor, missing file', () => {
  const r = 'User-agent: *\nDisallow: /private/\nAllow: /private/public\nDisallow: /*.pdf$\n\nUser-agent: leadprep\nDisallow: /';
  assert.equal(L.robotsAllows(r, '/', 'other-bot'), true); assert.equal(L.robotsAllows(r, '/private/x', 'other-bot'), false); assert.equal(L.robotsAllows(r, '/private/public', 'other-bot'), true);
  assert.equal(L.robotsAllows(r, '/a/b.pdf', 'other-bot'), false); assert.equal(L.robotsAllows(r, '/a/b.pdf?x', 'other-bot'), true);
  assert.equal(L.robotsAllows(r, '/', 'LeadPrep/1.0'), false); assert.equal(L.robotsAllows('', '/', 'x'), true); assert.equal(L.robotsAllows('User-agent: *\nDisallow:', '/a', 'x'), true); assert.equal(L.robotsAllows('User-agent: *\nDisallow: /', '/a', 'x'), false);
});
const page = L.extractReadableText(html) + '\nWe automate invoice reconciliation for agencies and SaaS finance teams worldwide.';
const good = { opener: 'Saw that Acme helps SaaS teams answer tickets faster; we do similar triage for sales replies.', angle: 'reply triage', confidence: 0.8, evidence_quote: 'We help SaaS teams answer tickets faster.' };
test('quality gate passes a real quote (case, whitespace, curly quotes tolerated)', () => {
  assert.equal(L.gateOpener(good, page, 'Dana', 'Acme').generic, false);
  assert.equal(L.gateOpener({ ...good, evidence_quote: 'we help  saas teams\nanswer tickets faster' }, page).generic, false);
  assert.ok(L.quoteInText('Trusted by 200 teams — including startups', page)); assert.ok(L.quoteInText('Trusted by 200 teams - including startups', page));
});
test('quality gate falls back to a generic flagged opener', () => {
  const g = (o, p = page) => L.gateOpener(o, p, 'Dana', 'Acme');
  assert.equal(g({ ...good, evidence_quote: 'We help banks detect fraud in real time' }).flag, 'evidence-not-in-page');
  assert.equal(g({ ...good, evidence_quote: '' }).flag, 'no-evidence-quote');
  assert.equal(g({ ...good, evidence_quote: 'We help' }).flag, 'evidence-not-in-page'); // too short to count as evidence
  assert.equal(g({ ...good, opener: 'word '.repeat(31) }).flag, 'opener-over-30-words');
  assert.equal(g(null).flag, 'llm-failed'); assert.equal(g(good, 'tiny').flag, 'no-page-text');
  assert.match(g(null).opener, /^Hi Dana, I came across Acme/); assert.equal(g(null).generic, true);
});
test('csv round trip with quotes, commas, newlines', () => {
  const rows = [{ a: 'x,y', b: 'say "hi"', c: 'line1\nline2' }, { a: '', b: 'plain', c: '' }];
  assert.deepEqual(L.parseCsv(L.toCsv(rows)), rows); assert.equal(L.parseCsv('﻿a,b\r\n1,2\r\n')[0].a, '1'); assert.equal(L.domainOf('https://www.Acme.io/path'), 'acme.io');
});
test('keepLeadRow: valid kept, placeholder-only problems kept in demo mode, real problems dropped', () => {
  assert.equal(L.keepLeadRow({ status: 'valid', issue_codes: '' }, false).keep, true);
  assert.equal(L.keepLeadRow({ status: 'invalid', issue_codes: 'reserved_domain;domain_mismatch;merged_duplicate' }, true).keep, true);
  assert.equal(L.keepLeadRow({ status: 'invalid', issue_codes: 'reserved_domain;domain_mismatch' }, false).keep, false);
  assert.equal(L.keepLeadRow({ status: 'invalid', issue_codes: 'reserved_domain;disposable' }, true).keep, false);
  assert.equal(L.keepLeadRow({ status: 'risky', issue_codes: 'typo_fixed' }, true).keep, false);
  assert.equal(L.keepLeadRow({ status: 'invalid', issue_codes: 'bad_syntax' }, true).keep, false);
});
