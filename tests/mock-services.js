#!/usr/bin/env node
/*
 * DEV-ONLY test double for Gmail, HubSpot, Gemini and Calendar, used by tests/dev-wiring.js to check the n8n wiring
 * (expressions, loops, branches, request shapes) without credentials. Its answers are NOT results: the Gemini double
 * returns the gold label from eval/replies.jsonl for known texts. Quality numbers come only from results/classifier.json
 * and results/e2e.json, produced against the real services.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { rulesClassify } = require('../src/rules');
const { parseDateText } = require('../src/dates');
const { addrOf } = require('../src/email');

const gold = fs.readFileSync(path.join(__dirname, '..', 'eval', 'replies.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const S = { labels: [{ id: 'INBOX', name: 'INBOX' }], drafts: [], modifies: [], sent: [], inserted: [], contacts: {}, companies: {}, deals: [], tasks: [], notes: [], calls: [], gemini: 0, n: 100 };
const nid = () => String(++S.n);

function geminiAnswer(req) {
  const sys = req.systemInstruction.parts[0].text; const user = req.contents.map((c) => c.parts[0].text).join('\n');
  if (/triage replies/.test(sys)) {
    if (/previous answer was rejected/.test(user)) return { category: 'other', confidence: 0.9, summary: 'repaired by double', referral: { name: null, email: null }, return_date: null, proposed_times: [], question: null };
    const body = user.split('--- EMAIL BODY')[1] || '';
    const row = gold.find((g) => body.includes(g.body.trim().slice(0, 40)));
    if (row) { const g = row.gold; return { category: g.category, confidence: 0.92, summary: `double: ${g.category}`, referral: g.referral || { name: null, email: null }, return_date: g.return_date, proposed_times: g.proposed_dates, question: g.has_question ? 'a question?' : null }; }
    const r = rulesClassify({ from: { email: 'x@y.z' }, subject: '', body, headers: {} }, '2026-06-02', parseDateText); return { ...r, confidence: 0.9 };
  }
  if (/short, plain, human email replies/.test(sys)) {
    const slots = (user.match(/SLOTS TO PROPOSE:\n((?:- .*\n?)+)/) || [, ''])[1];
    return { body: `Hi there,\n\nThanks for your note (draft written by the test double).\n${slots ? '\n' + slots : ''}\nBest,\nSam Rowan`, confirm_needed: /KIND: (question|objection)/.test(user) };
  }
  return {};
}
function route(method, url, body) {
  const u = new URL(url, 'http://x'); const p = u.pathname; S.calls.push(`${method} ${p}`);
  const send = (status, data) => ({ status, data });
  if (p === '/__state') return send(200, S);
  if (p === '/__reset') { Object.assign(S, { labels: [{ id: 'INBOX', name: 'INBOX' }], drafts: [], modifies: [], sent: [], inserted: [], contacts: {}, companies: {}, deals: [], tasks: [], notes: [], calls: [], gemini: 0 }); return send(200, {}); }
  if (p.startsWith('/gemini/')) { S.gemini++; return send(200, { candidates: [{ content: { parts: [{ text: JSON.stringify(geminiAnswer(body)) }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, totalTokenCount: 15 } }); }
  if (p.startsWith('/calendar/')) return send(200, { calendars: { primary: { busy: [{ start: '2026-06-09T13:00:00Z', end: '2026-06-09T15:00:00Z' }] } } });
  if (p.startsWith('/gmail/gmail/v1/users/me')) {
    const r = p.replace('/gmail/gmail/v1/users/me', '');
    if (r === '/profile') return send(200, { emailAddress: 'demo@example.test' });
    if (r === '/labels' && method === 'GET') return send(200, { labels: S.labels });
    if (r === '/labels') { if (S.labels.some((l) => l.name === body.name)) return send(409, { error: 'exists' }); const l = { id: 'Label_' + nid(), name: body.name }; S.labels.push(l); return send(200, l); }
    if (/^\/messages\/.+\/modify$/.test(r)) { S.modifies.push({ id: r.split('/')[2], add: body.addLabelIds }); return send(200, {}); }
    if (r === '/drafts') { const d = { id: 'd' + nid(), message: body.message }; S.drafts.push(d); return send(200, d); }
    if (r === '/messages/send') { S.sent.push(body); return send(200, { id: 's' + nid() }); }
    if (r === '/messages' && method === 'GET') return send(200, { messages: [{ id: 'm1' }] });
    if (r === '/messages') { S.inserted.push(body); return send(200, { id: 'm' + nid(), threadId: 't' + nid() }); }
    return send(404, {});
  }
  if (p.startsWith('/hubspot/')) {
    const r = p.replace('/hubspot', '');
    if (r.startsWith('/crm/v3/objects/contacts/batch/upsert')) return send(200, { results: body.inputs.map((i) => { const had = !!S.contacts[i.id]; S.contacts[i.id] = { id: S.contacts[i.id] ? S.contacts[i.id].id : nid(), properties: { ...(S.contacts[i.id] ? S.contacts[i.id].properties : {}), ...i.properties }, associations: {} }; return { id: S.contacts[i.id].id, new: !had }; }) });
    let m;
    if ((m = r.match(/^\/crm\/v3\/objects\/contacts\/([^/]+)$/)) && method === 'GET') { const k = decodeURIComponent(m[1]); const c = S.contacts[k]; if (!c) return send(404, { status: 'error' }); return send(200, { ...c, associations: { companies: { results: c.companyId ? [{ id: c.companyId }] : [] }, deals: { results: S.deals.filter((d) => d.contact === c.id).map((d) => ({ id: d.id })) } } }); }
    if (r === '/crm/v3/objects/contacts') { if (S.contacts[body.properties.email]) return send(409, { message: 'exists' }); const c = { id: nid(), properties: body.properties, companyId: ((body.associations || [])[0] || { to: {} }).to.id }; S.contacts[body.properties.email] = c; return send(201, c); }
    if ((m = r.match(/^\/crm\/v3\/objects\/contacts\/(\d+)$/)) && method === 'PATCH') { const c = Object.values(S.contacts).find((x) => x.id === m[1]); if (!c) return send(404, {}); Object.assign(c.properties, body.properties); return send(200, c); }
    if (r === '/crm/v3/pipelines/deals') return send(200, { results: [{ id: 'default', label: 'Sales', stages: [{ id: 'appt', label: 'Appointment Scheduled' }, { id: 'meet', label: 'Meeting requested' }, { id: 'won', label: 'Closed won' }] }] });
    if (r === '/crm/v3/objects/deals/search') { const cid = body.filterGroups[0].filters[0].value; return send(200, { results: S.deals.filter((d) => d.contact === cid).map((d) => ({ id: d.id, properties: { dealstage: d.properties.dealstage } })) }); }
    if (r === '/crm/v3/objects/deals') { const d = { id: nid(), properties: body.properties, contact: body.associations[0].to.id }; S.deals.push(d); return send(201, d); }
    if ((m = r.match(/^\/crm\/v3\/objects\/deals\/(\d+)$/))) { const d = S.deals.find((x) => x.id === m[1]); Object.assign(d.properties, body.properties); return send(200, d); }
    if (r === '/crm/v3/objects/tasks') { const t = { id: nid(), ...body }; S.tasks.push(t); return send(201, t); }
    if (r === '/crm/v3/objects/notes') { const t = { id: nid(), ...body }; S.notes.push(t); return send(201, t); }
    if (r === '/crm/v3/objects/companies/search') return send(200, { results: [] });
    if (r === '/crm/v3/objects/contacts/search') return send(200, { results: Object.values(S.contacts).filter((c) => c.properties.reply_category === 'interested').map((c) => ({ id: c.id, properties: c.properties })) });
    if (r === '/account-info/v3/details') return send(200, { portalId: 12345 });
    return send(404, { message: 'mock: unhandled ' + r });
  }
  return send(404, {});
}
const server = http.createServer((req, res) => {
  let b = ''; req.on('data', (d) => (b += d)); req.on('end', () => { let body = {}; try { body = b ? JSON.parse(b) : {}; } catch (e) { console.error('mock: bad JSON body for', req.url, b.slice(0, 100)); } const { status, data } = route(req.method, req.url, body); res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); });
});
if (require.main === module) server.listen(Number(process.env.MOCK_PORT || 4545), '127.0.0.1', () => console.log('mock services on', server.address().port));
module.exports = { server, S };
