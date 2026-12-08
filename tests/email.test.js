const test = require('node:test'); const assert = require('node:assert/strict');
const E = require('../src/email'); const I = require('../src/idempotency');
const OWN = 'demo.sales@inbox.example';
const mk = (o) => E.normalizeIncoming({ id: 'm1', threadId: 't1', labelIds: ['INBOX', 'UNREAD'], from: { value: [{ address: 'Pat@Acme.io', name: 'Pat Lee' }] }, subject: 'Re: hi', text: 'ok', headers: {}, ...o });

test('normalises full-parse and simple (payload.headers) shapes', () => {
  const a = mk({ headers: { 'message-id': '<a@x>', 'Auto-Submitted': 'no' } });
  assert.equal(a.from.email, 'pat@acme.io'); assert.equal(a.messageId, '<a@x>'); assert.equal(a.headers['auto-submitted'], 'no');
  const b = E.normalizeIncoming({ id: 'm2', threadId: 't', From: 'Sam Q <sam@q.com>', Subject: 'Hello', snippet: 'snip', payload: { headers: [{ name: 'Message-ID', value: '<z@q>' }, { name: 'Precedence', value: 'bulk' }] } });
  assert.equal(b.from.name, 'Sam Q'); assert.equal(b.subject, 'Hello'); assert.equal(b.body, 'snip'); assert.equal(b.headers.precedence, 'bulk');
});
test('html-only message is converted to text', () => { const m = mk({ text: undefined, html: '<p>Hi&nbsp;there</p><script>x()</script><p>Call me</p>' }); assert.match(m.body, /Hi there\s+Call me/); });
test('skips own mail, bulk and machine mail', () => {
  assert.deepEqual(E.skipDecision(mk({ from: 'Me <demo.sales@inbox.example>' }), OWN), { skip: true, reason: 'own-mail' });
  assert.equal(E.skipDecision(mk({ labelIds: ['SENT'] }), OWN).reason, 'own-mail');
  assert.equal(E.skipDecision(mk({ headers: { precedence: 'bulk' } }), OWN).reason, 'bulk');
  assert.equal(E.skipDecision(mk({ headers: { 'list-unsubscribe': '<mailto:x>' } }), OWN).reason, 'bulk');
  assert.equal(E.skipDecision(mk({ headers: { 'auto-submitted': 'auto-generated' } }), OWN).reason, 'auto-generated');
  assert.equal(E.skipDecision(mk({ from: 'noreply@shop.com' }), OWN).reason, 'no-reply-sender');
});
test('does NOT skip out-of-office auto-replies or bounces (they have routes)', () => {
  assert.equal(E.skipDecision(mk({ headers: { 'auto-submitted': 'auto-replied' } }), OWN).skip, false);
  assert.equal(E.skipDecision(mk({ from: 'Mail Delivery Subsystem <mailer-daemon@googlemail.com>', headers: { 'auto-submitted': 'auto-generated' } }), OWN).skip, false);
  assert.equal(E.skipDecision(mk({}), OWN).skip, false);
});
test('idempotency by message id', () => {
  const sd = {}; const m = mk({});
  assert.equal(E.skipDecision(m, OWN, I.loadSet(sd)).skip, false);
  I.markProcessed(sd, 'm1'); I.markProcessed(sd, 'm1');
  assert.deepEqual(sd.processed, ['gmail:m1']);
  assert.equal(E.skipDecision(m, OWN, I.loadSet(sd)).reason, 'already-processed');
  assert.equal(I.isProcessed(sd, 'm1'), true); assert.equal(I.isProcessed(sd, 'm2'), false);
  assert.equal(I.messageKey('abc'), 'gmail:abc'); assert.equal(I.actionKey('abc', 'note'), 'msg:abc:note');
});
test('processed set is capped', () => { const sd = {}; for (let i = 0; i < I.MAX_KEYS + 50; i++) I.markProcessed(sd, 'id' + i); assert.equal(sd.processed.length, I.MAX_KEYS); assert.equal(sd.processed[0], 'gmail:id50'); });
test('extracts the failed recipient from NDRs', () => {
  assert.equal(E.extractBounceRecipient('Delivery Status Notification (Failure)\n\nYour message wasn\'t delivered to Jo.Bloggs@Acme.com because the address couldn\'t be found.'), 'jo.bloggs@acme.com');
  assert.equal(E.extractBounceRecipient('Final-Recipient: rfc822; bob@old.example.org\nAction: failed'), 'bob@old.example.org');
  assert.equal(E.extractBounceRecipient('550 5.1.1 <ghost@corp.example.net>: Recipient address rejected: User unknown'), 'ghost@corp.example.net');
  assert.equal(E.extractBounceRecipient('nothing here'), null);
});
test('bodyForModel truncates', () => { assert.ok(E.bodyForModel('x'.repeat(9000), 100).endsWith('[...truncated]')); assert.equal(E.bodyForModel('a\r\n\r\n\r\n\r\nb'), 'a\n\nb'); });
test('buildRaw: reply headers, UTF-8 subject and body, base64url', () => {
  const raw = E.buildRaw({ from: { name: 'Sam Rowan', email: 's@x.com' }, to: { name: 'Zoë Müller', email: 'z@y.com' }, subject: 'Re: Grüße', text: 'Hallo\nWelt ü', inReplyTo: '<a@y>', references: '<a@y>', date: new Date('2026-06-02T09:00:00Z') });
  assert.match(raw, /^From: "Sam Rowan" <s@x.com>/); assert.match(raw, /In-Reply-To: <a@y>/); assert.match(raw, /Subject: =\?UTF-8\?B\?/); assert.match(raw, /To: =\?UTF-8\?B\?[^ ]+ <z@y.com>/);
  const body = raw.split('\r\n\r\n')[1].replace(/\r\n/g, ''); assert.equal(Buffer.from(body, 'base64').toString('utf8'), 'Hallo\r\nWelt ü');
  assert.match(E.b64url(Buffer.from('???>>>')), /^[A-Za-z0-9_-]+$/);
});
test('helpers', () => { assert.equal(E.replySubject('Hello'), 'Re: Hello'); assert.equal(E.replySubject('RE: Hello'), 'RE: Hello'); assert.equal(E.firstName('Dana Whitfield', 'x@y.com'), 'Dana'); assert.equal(E.firstName('', 'dana.w@y.com'), 'Dana'); });
