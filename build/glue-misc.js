// Code-node bodies for workflows 00, 03 and 99.
/* eslint-disable no-undef */
const G = {};

// ---- 00 error handler
G.errBuild = function () {
  const e = $json; const ex = e.execution || {}; const wf = e.workflow || {};
  const own = $('Get profile').first().json.emailAddress;
  const text = `An n8n workflow failed.\n\nWorkflow: ${wf.name}\nNode: ${ex.lastNodeExecuted || '(unknown)'}\nError: ${(ex.error && ex.error.message) || 'unknown'}\nExecution: ${ex.url || ex.id || ''}\n\nMessages that failed were NOT marked ai/processed and nothing was sent to any prospect.`;
  return { json: { own, call: sendCall(own, `[AI inbox] ERROR in ${wf.name}`, text) } };
};

// ---- 03 digest
G.digestFan = function () {
  const cats = ['interested', 'question', 'objection', 'not_now', 'referral', 'unsubscribe', 'out_of_office', 'bounce', 'other'];
  return [...cats, 'processed', 'needs-human'].map((c) => ({ json: { cat: c, url: `${GM}/messages?maxResults=200&q=${encodeURIComponent('label:' + (c === 'needs-human' ? c : 'ai/' + c) + ' newer_than:1d')}` } }));
};
G.digestCounts = function () {
  const fan = $('Fan out labels').all(); const counts = {}; let needsHuman = 0;
  $input.all().forEach((it, i) => { const c = fan[i].json.cat; const n = (it.json.messages || []).length; if (c === 'needs-human') needsHuman = n; else if (c !== 'processed') counts[c] = n; });
  const now = Date.now();
  return [{ json: { counts: countByCategory(counts), needsHuman, hotBody: { filterGroups: [{ filters: [{ propertyName: 'reply_category', operator: 'EQ', value: 'interested' }, { propertyName: 'lastmodifieddate', operator: 'GTE', value: String(now - 86400000) }] }], properties: ['firstname', 'lastname', 'email', 'company', 'last_reply_summary'], limit: 20 } } }];
};
G.digestBuild = function () {
  const base = $('Count labels').first().json; const own = $('Get profile').first().json.emailAddress;
  const portal = ($('Portal id').first().json || {}).portalId || '';
  const hot = (($('Hot leads').first().json.results) || []).map((r) => ({ name: [r.properties.firstname, r.properties.lastname].filter(Boolean).join(' '), email: r.properties.email, company: r.properties.company, summary: r.properties.last_reply_summary, link: hubspotContactLink(portal, r.id) }));
  const d = buildDigest({ date: new Date().toISOString().slice(0, 10), counts: base.counts, needsHuman: base.needsHuman, hot });
  return [{ json: { digest: d, call: sendCall(own, d.subject, d.text, d.html) } }];
};

// ---- 99 test feeder
G.feeder = function () {
  const msgs = $json.body.messages || [];
  return msgs.map((m) => {
    const raw = buildRaw({ from: { name: m.from_name, email: m.from_email }, to: { email: m.to || 'sales@harbor-demo.example' }, subject: m.subject || '(no subject)', text: m.body, date: new Date(), messageId: `<feed-${m.id || Date.now()}-${Math.random().toString(36).slice(2, 8)}@test-feeder.invalid>`, headers: { 'X-Test-Feeder': '1', ...(m.headers || {}) } });
    const c = insertCall(raw);
    return { json: { eval_id: m.id || null, call: c, t_insert: Date.now() } };
  });
};
G.feederDone = function () {
  const src = $('Build raw messages').all();
  return [{ json: { inserted: $input.all().map((it, i) => ({ eval_id: src[i].json.eval_id, gmail_id: it.json.id || null, thread_id: it.json.threadId || null, t_insert: src[i].json.t_insert, error: it.json.error ? JSON.stringify(it.json.error).slice(0, 200) : null })) } }];
};
G.cleanupBuild = function () {
  const b = $json.body || {}; const threads = [...new Set(b.threadIds || [])];
  if (!threads.length) return [{ json: { call: { method: 'GET', url: GM + '/profile', body: {} }, none: true } }];
  return threads.map((t) => ({ json: { call: { method: 'DELETE', url: GM + '/threads/' + encodeURIComponent(t), body: {} } } }));
};
G.cleanupDone = function () { return [{ json: { deleted: $input.all().filter((i) => !i.json.error && !i.json.emailAddress).length, attempted: $input.all().length } }]; };
G.verifyFan = function () {
  const threads = [...new Set(($json.body || {}).threadIds || [])];
  return [{ json: { kind: 'labels', url: GM + '/labels' } }, ...threads.map((t) => ({ json: { kind: 'thread', threadId: t, url: GM + '/threads/' + encodeURIComponent(t) + '?format=minimal' } }))];
};
G.verifyDone = function () {
  const fan = $('Build verify requests').all(); const labels = {}; const threads = [];
  $input.all().forEach((it, i) => {
    if (fan[i].json.kind === 'labels') for (const l of it.json.labels || []) labels[l.id] = l.name;
    else threads.push({ threadId: fan[i].json.threadId, error: it.json.error ? JSON.stringify(it.json.error).slice(0, 120) : null, messages: (it.json.messages || []).map((m) => ({ id: m.id, labelIds: m.labelIds || [] })) });
  });
  return [{ json: { labels, threads } }];
};
module.exports = G;
