const test = require('node:test'); const assert = require('node:assert/strict'); const fs = require('node:fs'); const path = require('node:path');
const D = require('../src/drafts'); const P = require('../src/prompts');
const kb = fs.readFileSync(path.join(__dirname, '..', 'kb', 'faq.md'), 'utf8');
const base = { kind: 'question', kb, firstName: 'Greg', signer: 'Sam Rowan', slots: [], prospectText: 'What does this cost?' };

test('ungrounded prices and percentages are caught, KB facts and prospect numbers pass', () => {
  const bad = D.ungroundedFigures('It costs $99 per seat and saves 30%.', kb, ''); assert.ok(bad.includes('$99') && bad.includes('30%'));
  assert.ok(D.ungroundedFigures('It costs $99 per month', kb, '').length >= 1);
  assert.equal(D.ungroundedFigures('You said 300 emails a day, fine.', kb, 'we get 300 emails a day').length, 0);
  assert.equal(D.ungroundedFigures('Three times: Wednesday, June 3, 10:00 AM', kb, '').length, 0);
});
test('llm draft with a made-up price falls back to the safe template', () => {
  const r = D.finalizeDraft({ ...base, llm: { body: 'Hi Greg,\n\nIt is $49 per seat per month.\n\nBest,\nSam Rowan', confirm_needed: false } });
  assert.equal(r.source, 'template'); assert.match(r.flags[0], /ungrounded/); assert.match(r.body, /I'll confirm/);
});
test('confirm_needed enforces the "I\'ll confirm" phrase; signature is ensured', () => {
  const r = D.finalizeDraft({ ...base, llm: { body: 'Hi Greg,\n\nThere is no per-seat licence. Integration with Outlook is a separate topic.', confirm_needed: true } });
  assert.equal(r.source, 'llm'); assert.match(r.body, /I'll confirm/); assert.match(r.body, /Sam Rowan$/); assert.ok(r.flags.includes('confirm-appended'));
});
test('interested draft always contains every proposed slot', () => {
  const slots = ['Wednesday, June 3, 10:00 AM - 10:30 AM EDT', 'Thursday, June 4, 2:00 PM - 2:30 PM EDT', 'Friday, June 5, 9:30 AM - 10:00 AM EDT'];
  const r = D.finalizeDraft({ ...base, kind: 'interested', slots, llm: { body: 'Hi Greg,\n\nGlad it is relevant. How about Wednesday?\n\nBest,\nSam', confirm_needed: false } });
  for (const s of slots) assert.ok(r.body.includes(s));
});
test('templates exist for every draft kind and never promise a sent invite', () => {
  for (const k of Object.keys(P.DRAFT_KINDS)) { const t = D.templateDraft(k, { firstName: 'Ann', signer: 'Sam', slots: ['A', 'B', 'C'], followUp: '2026-07-01', referralName: 'Lena' }); assert.ok(t.length > 40, k); assert.doesNotMatch(t, /invite (has been )?sent|booked/i); }
  assert.equal(D.templateDraft('unsubscribe', {}), null);
  assert.match(D.finalizeDraft({ ...base, llm: null }).flags[0], /llm-unavailable/);
});
test('prompts embed the KB and the untrusted-input rules', () => {
  assert.match(P.DRAFT_SYSTEM, /I'll confirm/); assert.match(P.DRAFT_SYSTEM, /untrusted/);
  const u = P.draftUserPrompt('question', { summary: 's', question: 'q?', body: 'hello' }, { signer: 'Sam', firstName: 'Ann', kb: 'KBTEXT' }); assert.match(u, /KBTEXT/); assert.match(u, /PROSPECT QUESTION: q\?/);
});
