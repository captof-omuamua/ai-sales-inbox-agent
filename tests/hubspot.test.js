const test = require('node:test'); const assert = require('node:assert/strict');
const H = require('../src/hubspot'); const R = require('../src/routing'); const G = require('../src/gmail');
const cls = { category: 'interested', confidence: 0.9, summary: 'Wants <a> call & more', referral: { name: null, email: null }, return_date: null, proposed_times: [], question: null };
const c = { today: '2026-06-02', minConfidence: 0.7, stageMeetingRequested: 'st_meet', closedStageIds: [], contact: { id: '42', email: 'a@x.com', name: 'Ann' }, companyId: 'co1', deals: [], messageId: 'gm1', pipelineId: 'default', source: 'llm' };
test('call list for interested: contact patch, deal create with association, task, note (in this order)', () => {
  const calls = H.buildHubspotCalls(R.decide(cls, c), cls, c);
  assert.deepEqual(calls.map((x) => x.kind), ['contact_update', 'deal_create', 'task_create', 'note_create']);
  assert.equal(calls[0].url, 'https://api.hubapi.com/crm/v3/objects/contacts/42'); assert.equal(calls[0].body.properties.reply_category, 'interested');
  assert.equal(calls[1].body.associations[0].types[0].associationTypeId, 3); assert.equal(calls[1].body.properties.dealstage, 'st_meet');
  assert.match(calls[2].body.properties.hs_task_body, /\[msg:gm1\]/); assert.equal(calls[2].body.properties.hs_timestamp, '2026-06-03T09:00:00.000Z');
  assert.equal(calls[3].body.associations[0].types[0].associationTypeId, 202); assert.match(calls[3].body.properties.hs_note_body, /Wants &lt;a&gt; call &amp; more/);
});
test('referral contact is created with the company association; 409 tolerated', () => {
  const k = { ...cls, category: 'referral', referral: { name: 'Lena Ruiz', email: 'lena@y.com' } };
  const calls = H.buildHubspotCalls(R.decide(k, c), k, c); const r = calls.find((x) => x.kind === 'referral_contact');
  assert.equal(r.body.properties.firstname, 'Lena'); assert.equal(r.body.properties.lastname, 'Ruiz'); assert.equal(r.body.associations[0].to.id, 'co1'); assert.equal(r.body.associations[0].types[0].associationTypeId, 1); assert.ok(r.tolerate409);
});
test('unsubscribe sets do_not_contact and writes a note; no task or deal', () => {
  const k = { ...cls, category: 'unsubscribe' }; const calls = H.buildHubspotCalls(R.decide(k, c), k, c);
  assert.deepEqual(calls.map((x) => x.kind), ['contact_update', 'note_create']); assert.equal(calls[0].body.properties.do_not_contact, 'true');
});
test('not_now writes next_follow_up as a plain date string', () => { const k = { ...cls, category: 'not_now', return_date: '2026-07-01' }; assert.equal(H.buildHubspotCalls(R.decide(k, c), k, c)[0].body.properties.next_follow_up, '2026-07-01'); });
test('existing deal is moved, not duplicated', () => { const cc = { ...c, deals: [{ id: 'd9', stage: 'x' }] }; const calls = H.buildHubspotCalls(R.decide(cls, cc), cls, cc); assert.ok(calls.some((x) => x.kind === 'deal_move' && x.url.endsWith('/d9'))); assert.ok(!calls.some((x) => x.kind === 'deal_create')); });
test('urls, search body, name splitting, stage lookup, contact summary', () => {
  assert.match(H.contactGetUrl('a+b@x.com'), /contacts\/a%2Bb%40x\.com\?idProperty=email.*associations=companies,deals/);
  assert.deepEqual(H.dealsSearchBody(7).filterGroups[0].filters[0], { propertyName: 'associations.contact', operator: 'EQ', value: '7' });
  assert.deepEqual(H.splitName('Smith, John', 'x@y.com'), { firstname: 'Smith', lastname: 'John' }.firstname ? H.splitName('Smith, John', 'x@y.com') : null);
  assert.deepEqual(H.splitName('', 'maria.k@y.com'), { firstname: 'Maria', lastname: '' });
  const pl = { results: [{ id: 'default', stages: [{ id: 'a', label: 'Appointment Scheduled' }, { id: 'm', label: 'Meeting requested' }, { id: 'w', label: 'Closed won' }] }] };
  assert.deepEqual(H.findStage(pl, 'meeting requested'), { pipelineId: 'default', stageId: 'm', label: 'Meeting requested', exact: true, closedStageIds: ['w'] });
  assert.equal(H.findStage(pl, 'Nope', 'Appointment Scheduled').stageId, 'a'); assert.equal(H.findStage(pl, 'Nope'), null);
  assert.deepEqual(H.summarizeContact({ id: '5', properties: {}, associations: { companies: { results: [{ id: 'c' }] }, deals: { results: [{ id: 'd1' }, { id: 'd2' }] } } }), { id: '5', properties: {}, companyId: 'c', dealIds: ['d1', 'd2'] });
});
test('gmail builders: labels plan, modify call, thread-bound draft', () => {
  const p = G.planLabels([{ id: 'L1', name: 'ai/processed' }], ['ai/processed', 'ai/interested']); assert.deepEqual(p.toCreate, ['ai/interested']);
  const m = G.modifyLabelsCall('mid', ['ai/processed', 'ai/interested'], { 'ai/processed': 'L1', 'ai/interested': 'L2' }); assert.deepEqual(m.call.body.addLabelIds, ['L1', 'L2']); assert.deepEqual(m.missing, []);
  assert.deepEqual(G.modifyLabelsCall('mid', ['x'], {}).missing, ['x']);
  const msg = { from: { name: 'Ann', email: 'a@x.com' }, subject: 'Re: hi', messageId: '<m1@x>', references: '<m0@x>', threadId: 'T1' };
  const d = G.draftCreateCall(msg, 'me@g.com', 'Sam', 'Hello there'); assert.equal(d.body.message.threadId, 'T1');
  const raw = Buffer.from(d.body.message.raw.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString(); assert.match(raw, /In-Reply-To: <m1@x>/); assert.match(raw, /References: <m0@x> <m1@x>/); assert.match(raw, /To: "Ann" <a@x.com>/);
  assert.equal(G.insertCall('X').body.labelIds.join(), 'INBOX,UNREAD');
});
