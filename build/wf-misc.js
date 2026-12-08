const { WF, bundle, sticky, code, http, cred } = require('./lib');
const { WF_IDS, NAMES } = require('./ids');
const G = require('./glue-misc');
const body = (fn) => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).trim(); };
const P = (c, r) => [200 + c * 230, 120 + r * 190];
const call = (wf, name, pos) => http(wf, name, pos, { method: '={{ $json.call.method }}', url: '={{ $json.call.url }}', auth: 'gmail', body: '={{ JSON.stringify($json.call.body) }}', retry: { tries: 2, wait: 2000 } });

function errorHandler(opts = {}) {
  const wf = new WF(WF_IDS.error, NAMES.error);
  const B = bundle(['email', 'gmail']);
  sticky(wf, '## 00 Error handler\nSet as the Error Workflow of 01, 02 and 03. Emails an alert to the demo mailbox. Never contacts a prospect.', [-20, -40], [460, 110], 7);
  const t = wf.add('Error Trigger', 'n8n-nodes-base.errorTrigger', 1, P(0, 0));
  const prof = http(wf, 'Get profile', P(1, 0), { method: 'GET', url: 'https://gmail.googleapis.com/gmail/v1/users/me/profile', auth: 'gmail' });
  const b = code(wf, 'Build alert', P(2, 0), B + '\n' + body(G.errBuild), 'runOnceForAllItems');
  // Error Trigger output is replaced by the profile call, so read it back by node name
  wf.nodes.find((n) => n.name === 'Build alert').parameters.jsCode = (B + '\n' + body(G.errBuild)).replace('const e = $json;', "const e = $('Error Trigger').first().json;");
  const s = call(wf, 'Send alert email', P(3, 0));
  wf.chain(t, prof, b, s);
  return wf;
}

function digest(opts = {}) {
  const wf = new WF(WF_IDS.digest, NAMES.digest, { errorWorkflow: WF_IDS.error });
  const B = bundle(['schema', 'email', 'gmail', 'hubspot', 'digest']);
  sticky(wf, '## 03 Daily digest\nRuns at 08:00 (n8n timezone) and on POST /webhook/digest-run. Counts the ai/<category> labels from the last 24 h, lists hot leads (interested, modified in the last 24 h) with HubSpot links, and emails the digest to the demo mailbox itself.', [-20, -40], [640, 120], 7);
  const sch = wf.add('Every day 08:00', 'n8n-nodes-base.scheduleTrigger', 1.2, P(0, 0), { rule: { interval: [{ field: 'cronExpression', expression: '0 8 * * *' }] } });
  const web = wf.add('Manual webhook', 'n8n-nodes-base.webhook', 2, P(0, 1.2), { httpMethod: 'POST', path: 'digest-run', responseMode: 'lastNode', options: {} }, { webhookId: 'digest-run-0001' });
  const fan = code(wf, 'Fan out labels', P(1, 0), B + '\n' + body(G.digestFan), 'runOnceForAllItems');
  const list = http(wf, 'List messages per label', P(2, 0), { method: 'GET', url: '={{ $json.url }}', auth: 'gmail' });
  const cnt = code(wf, 'Count labels', P(3, 0), B + '\n' + body(G.digestCounts), 'runOnceForAllItems');
  const hot = http(wf, 'Hot leads', P(4, 0), { auth: 'hubspot', url: 'https://api.hubapi.com/crm/v3/objects/contacts/search', body: '={{ JSON.stringify($json.hotBody) }}', onError: 'continueRegularOutput' });
  const portal = http(wf, 'Portal id', P(5, 0), { method: 'GET', auth: 'hubspot', url: 'https://api.hubapi.com/account-info/v3/details', onError: 'continueRegularOutput' });
  const prof = http(wf, 'Get profile', P(6, 0), { method: 'GET', url: 'https://gmail.googleapis.com/gmail/v1/users/me/profile', auth: 'gmail' });
  const b = code(wf, 'Build digest', P(7, 0), B + '\n' + body(G.digestBuild), 'runOnceForAllItems');
  const s = call(wf, 'Send digest email', P(8, 0));
  wf.link(sch, fan); wf.link(web, fan); wf.chain(fan, list, cnt, hot, portal, prof, b, s);
  return wf;
}

function feeder(opts = {}) {
  const wf = new WF(WF_IDS.feeder, NAMES.feeder);
  const B = bundle(['email', 'gmail']);
  sticky(wf, '## 99 Test feeder (TEST ONLY)\nPOST /webhook/test-feed {"messages":[{id,from_name,from_email,subject,body,headers?}]} inserts raw RFC 822 messages into the demo INBOX (labels INBOX + UNREAD) with users.messages.insert, as if they had just arrived. Nothing is sent. Deactivate this workflow in production.', [-20, -40], [640, 130], 5);
  const w = wf.add('Webhook test-feed', 'n8n-nodes-base.webhook', 2, P(0, 0), { httpMethod: 'POST', path: 'test-feed', responseMode: 'lastNode', options: {} }, { webhookId: 'test-feed-0001' });
  const b = code(wf, 'Build raw messages', P(1, 0), B + '\n' + body(G.feeder), 'runOnceForAllItems');
  const ins = http(wf, 'Gmail users.messages.insert', P(2, 0), { method: '={{ $json.call.method }}', url: '={{ $json.call.url }}', auth: 'gmail', body: '={{ JSON.stringify($json.call.body) }}', onError: 'continueRegularOutput' });
  const d = code(wf, 'Summarise inserted', P(3, 0), body(G.feederDone), 'runOnceForAllItems');
  wf.chain(w, b, ins, d);
  const w2 = wf.add('Webhook test-feed-cleanup', 'n8n-nodes-base.webhook', 2, P(0, 1.3), { httpMethod: 'POST', path: 'test-feed-cleanup', responseMode: 'lastNode', options: {} }, { webhookId: 'test-feed-cleanup-0001' });
  const c1 = code(wf, 'Build thread deletes', P(1, 1.3), B + '\n' + body(G.cleanupBuild), 'runOnceForAllItems');
  const c2 = http(wf, 'Delete test thread', P(2, 1.3), { method: '={{ $json.call.method }}', url: '={{ $json.call.url }}', auth: 'gmail', onError: 'continueRegularOutput' });
  const c3 = code(wf, 'Cleanup summary', P(3, 1.3), body(G.cleanupDone), 'runOnceForAllItems');
  wf.chain(w2, c1, c2, c3);
  const w3 = wf.add('Webhook test-verify', 'n8n-nodes-base.webhook', 2, P(0, 2.6), { httpMethod: 'POST', path: 'test-verify', responseMode: 'lastNode', options: {} }, { webhookId: 'test-verify-0001' });
  const v1 = code(wf, 'Build verify requests', P(1, 2.6), body(G.verifyFan).replace(/GM/g, "'https://gmail.googleapis.com/gmail/v1/users/me'"), 'runOnceForAllItems');
  const v2 = http(wf, 'Read label or thread', P(2, 2.6), { method: 'GET', url: '={{ $json.url }}', auth: 'gmail', onError: 'continueRegularOutput' });
  const v3 = code(wf, 'Verify summary', P(3, 2.6), body(G.verifyDone), 'runOnceForAllItems');
  wf.chain(w3, v1, v2, v3);
  return wf;
}
module.exports = { errorHandler, digest, feeder };
