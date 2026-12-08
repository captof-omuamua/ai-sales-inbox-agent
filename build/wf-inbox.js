// Workflow 02: inbox agent.
const fs = require('fs');
const path = require('path');
const { WF, bundle, sticky, noop, code, ifNode, http, cred } = require('./lib');
const { WF_IDS, NAMES } = require('./ids');
const G = require('./glue-inbox');

const body = (fn) => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).trim(); };
const P = (col, row) => [200 + col * 230, 120 + row * 190];
const CORE = ['schema', 'dates', 'email', 'idempotency', 'rules', 'routing', 'hubspot', 'gmail', 'drafts', 'prompts', 'slots'];

function config(opts) {
  return {
    own_email: '',                       // optional: your demo mailbox address, extra guard against processing your own mail
    signer_name: 'Sam Rowan',            // name used to sign drafts
    timezone: 'America/New_York',        // time zone for proposed meeting slots
    calendar_id: 'primary',              // Google Calendar id used for free/busy
    gemini_model: opts.model || 'gemini-3.5-flash-lite',
    thinking_level: 'minimal',          // Gemini 3.x thinking level; remove the key for models that do not accept it
    min_confidence: 0.7,                 // below this the message goes to a human
    follow_up_days: 90,                  // default next_follow_up for not_now without a date
    stage_label: 'Meeting requested',    // HubSpot deal stage used for interested replies
    stage_fallback_label: 'Appointment Scheduled',
    slots_count: 3, work_start: 9, work_end: 17, slot_minutes: 30, horizon_days: 10, min_notice_hours: 24,
    kb: fs.readFileSync(path.join(__dirname, '..', 'kb', 'faq.md'), 'utf8'),
  };
}

function build(opts = {}) {
  const wf = new WF(WF_IDS.inbox, NAMES.inbox, { errorWorkflow: WF_IDS.error, saveExecutionProgress: true });
  const B = bundle(CORE);
  const C = (fn, extra = '') => `${B}\n\n// ---- node logic\n${extra}${body(fn)}`;
  const each = 'runOnceForEachItem';
  const hs = (name, pos, o) => http(wf, name, pos, { auth: 'hubspot', timeout: 30000, onError: 'continueRegularOutput', ...o });

  sticky(wf, '## 02 Inbox agent\nGmail Trigger polls every minute. Each message is processed on its own (Loop, batch 1): skip rules -> labels -> HubSpot lookup -> Gemini classify (validate, retry once, fall back to rules) -> route -> drafts (never sent) -> HubSpot + Gmail writes.\nEdit thresholds, model, calendar and signer in the Config node.', [-20, -60], [520, 150], 7);
  sticky(wf, '### Ensure labels\nai/<category>, ai/processed, ai/error and needs-human are created on first use.', P(4, 0).map((v, i) => v + (i ? -100 : -30)), [330, 110]);
  sticky(wf, '### HubSpot lookup\nContact by email (created if unknown), its company and deals, and the deal stage id for "Meeting requested".', P(8, 0).map((v, i) => v + (i ? -100 : -30)), [560, 110]);

  // ---- trigger
  const trig = opts.dev
    ? wf.add('Dev webhook (test double)', 'n8n-nodes-base.webhook', 2, P(0, 0), { httpMethod: 'POST', path: 'dev-inbox', responseMode: 'onReceived', options: {} }, { webhookId: 'dev-inbox-0001' })
    : wf.add('Gmail Trigger', 'n8n-nodes-base.gmailTrigger', 1.3, P(0, 0), { pollTimes: { item: [{ mode: 'everyMinute' }] }, simple: false, filters: { q: 'in:inbox -from:me -label:ai/processed -label:ai/error' }, options: {} }, { credentials: cred('gmail') });
  let first = trig;
  if (opts.dev) { first = code(wf, 'Dev unpack', P(0.8, 0), body(G.devUnpack)); wf.link(trig, first); }
  const cfgN = code(wf, 'Config', P(1.6, 0), body(G.config).replace('__CONFIG__', JSON.stringify(config(opts), null, 2)));
  const loop = wf.add('Loop over messages', 'n8n-nodes-base.splitInBatches', 3, P(2.6, 0), { batchSize: 1, options: {} });
  wf.link(first, cfgN); wf.link(cfgN, loop);
  const prep = code(wf, 'Prepare', P(3.6, 0), C(G.prepare), each);
  wf.link(loop, prep, 1);
  const skipQ = ifNode(wf, 'Skip?', P(4.6, 0), '={{ $json.skip }}');
  const skipped = noop(wf, 'Skipped (own, bulk, auto or done)', P(4.6, 1.1));
  wf.link(prep, skipQ); wf.link(skipQ, skipped, 0); wf.link(skipped, loop);

  // ---- labels
  const gl = http(wf, 'Get labels', P(5.6, 0), { method: 'GET', url: 'https://gmail.googleapis.com/gmail/v1/users/me/labels', auth: 'gmail', retry: { tries: 4, wait: 10000 }, onError: 'continueRegularOutput' });
  const pl = code(wf, 'Plan labels', P(6.6, 0), C(G.planLabels), 'runOnceForAllItems');
  const cq = ifNode(wf, 'Labels missing?', P(7.6, 0), '={{ $json.create }}');
  const cl = http(wf, 'Create label', P(7.6, 1.1), { url: 'https://gmail.googleapis.com/gmail/v1/users/me/labels', auth: 'gmail', body: '={{ JSON.stringify($json.body) }}', onError: 'continueRegularOutput' });
  const col = code(wf, 'Collect labels', P(8.6, 0), C(G.collectLabels), 'runOnceForAllItems');
  wf.link(skipQ, gl, 1); wf.chain(gl, pl, cq); wf.link(cq, cl, 0); wf.link(cq, col, 1); wf.link(cl, col);

  // ---- HubSpot lookup
  const gc = hs('Get contact', P(9.6, 0), { method: 'GET', url: '={{ $json.ctx.hsContactUrl }}' });
  const cs = code(wf, 'Contact state', P(10.6, 0), C(G.contactState), each);
  const ce = ifNode(wf, 'Contact exists?', P(11.6, 0), '={{ !!$json.ctx.hs.id }}');
  const cc = hs('Create contact', P(11.6, 1.1), { url: 'https://api.hubapi.com/crm/v3/objects/contacts', body: '={{ JSON.stringify($json.ctx.hsCreateBody) }}' });
  const cr = code(wf, 'Contact ready', P(12.6, 0), C(G.contactReady), each);
  wf.link(col, gc); wf.chain(gc, cs, ce); wf.link(ce, cr, 0); wf.link(ce, cc, 1); wf.link(cc, cr);
  const gp = hs('Get pipelines', P(0, 3.1), { method: 'GET', url: 'https://api.hubapi.com/crm/v3/pipelines/deals' });
  const sdl = hs('Search deals', P(1, 3.1), { url: 'https://api.hubapi.com/crm/v3/objects/deals/search', body: '={{ JSON.stringify($("Contact ready").first().json.ctx.dealsSearchBody) }}' });
  const ld = code(wf, 'Lookup done', P(2, 3.1), C(G.lookupDone), each);
  wf.link(cr, gp); wf.chain(gp, sdl, ld);

  // ---- classify
  const model = '={{ "https://generativelanguage.googleapis.com/v1beta/models/" + $("Config").first().json._cfg.gemini_model + ":generateContent" }}';
  const g1 = http(wf, 'Gemini classify', P(3, 3.1), { url: model, auth: 'gemini', body: '={{ JSON.stringify($("Lookup done").first().json.ctx.geminiBody) }}', timeout: 60000, retry: { tries: 3, wait: 5000 }, onError: 'continueRegularOutput' });
  const v1 = code(wf, 'Validate 1', P(4, 3.1), C(G.validate1), each);
  const q1 = ifNode(wf, 'Valid JSON and schema?', P(5, 3.1), '={{ $json.ok }}');
  const g2 = http(wf, 'Gemini retry (repair)', P(5, 4.3), { url: model, auth: 'gemini', body: '={{ JSON.stringify($("Validate 1").first().json.ctx.repairBody) }}', timeout: 60000, retry: { tries: 2, wait: 5000 }, onError: 'continueRegularOutput' });
  const v2 = code(wf, 'Validate 2 (rules fallback)', P(6, 4.3), C(G.validate2), each);
  const dec = code(wf, 'Decide', P(7, 3.1), C(G.decide), each);
  wf.chain(ld, g1, v1, q1); wf.link(q1, dec, 0); wf.link(q1, g2, 1); wf.chain(g2, v2); wf.link(v2, dec);
  // the Validate 2 node name has parentheses: keep a plain alias in code references
  // ---- route: slots
  const sq = ifNode(wf, 'Needs slots?', P(8, 3.1), '={{ $json.ctx.plan.needsSlots }}');
  const fb = http(wf, 'Calendar free/busy', P(9, 3.1), { url: 'https://www.googleapis.com/calendar/v3/freeBusy', auth: 'calendar', body: '={{ JSON.stringify($("Decide").first().json.ctx.freeBusyBody) }}', onError: 'continueRegularOutput' });
  const ps = code(wf, 'Pick slots', P(10, 3.1), C(G.pickSlots), each);
  const ns = code(wf, 'No slots needed', P(9, 4.3), C(G.noSlots), each);
  wf.link(dec, sq); wf.link(sq, fb, 0); wf.link(sq, ns, 1); wf.chain(fb, ps);
  // ---- draft
  const dq = ifNode(wf, 'Needs draft?', P(11, 3.1), '={{ !!$json.ctx.plan.draftKind }}');
  const bp = code(wf, 'Build draft prompt', P(12, 3.1), C(G.buildDraftPrompt), each);
  const gd = http(wf, 'Gemini draft', P(13, 3.1), { url: model, auth: 'gemini', body: '={{ JSON.stringify($("Build draft prompt").first().json.ctx.draftBody) }}', timeout: 60000, retry: { tries: 2, wait: 5000 }, onError: 'continueRegularOutput' });
  const fd = code(wf, 'Finish draft (grounding checks)', P(14, 3.1), C(G.finishDraft), each);
  const nd = code(wf, 'No draft', P(12, 4.3), C(G.noDraft), each);
  wf.link(ps, dq); wf.link(ns, dq); wf.link(dq, bp, 0); wf.link(dq, nd, 1); wf.chain(bp, gd, fd);

  // ---- writes
  const ph = code(wf, 'Plan HubSpot calls', P(0, 5.7), C(G.planHubspot), 'runOnceForAllItems');
  const hc = hs('HubSpot call', P(1, 5.7), { method: '={{ $json.call.method }}', url: '={{ $json.call.url }}', body: '={{ JSON.stringify($json.call.body) }}', retry: { tries: 2, wait: 2000 }, extra: {} });
  const ch = code(wf, 'Collect HubSpot', P(2, 5.7), C(G.collectHubspot), 'runOnceForAllItems');
  const gcall = http(wf, 'Gmail call (draft, labels)', P(3, 5.7), { method: '={{ $json.call.method }}', url: '={{ $json.call.url }}', auth: 'gmail', body: '={{ JSON.stringify($json.call.body) }}', retry: { tries: 5, wait: 15000 }, onError: 'continueRegularOutput' });
  const fin = code(wf, 'Finish', P(4, 5.7), C(G.finish), 'runOnceForAllItems');
  wf.link(fd, ph); wf.link(nd, ph); wf.chain(ph, hc, ch, gcall, fin); wf.link(fin, loop);
  const sum = code(wf, 'Run summary (alerts on failures)', P(3.6, 1.1), body(G.runSummary), 'runOnceForAllItems');
  wf.link(loop, sum, 0);
  sticky(wf, '### Writes\nHubSpot: contact properties, deal, task, note, referral contact. Gmail: reply draft in the thread + labels. Nothing is ever sent to the prospect.', P(0, 5.7).map((v, i) => v + (i ? -110 : -30)), [940, 100]);
  sticky(wf, '### Route\nSlots from Calendar free/busy for interested replies, then a Gemini draft grounded in kb/faq.md (template fallback when the model fails or states a figure that is not in the KB).', P(8, 3.1).map((v, i) => v + (i ? -110 : -30)), [1500, 100]);
  return wf;
}
module.exports = { build, config };
