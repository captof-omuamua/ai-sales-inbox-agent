// Code-node bodies for workflow 02. Each function is real JS (so it can be syntax-checked) whose body is pasted
// into an n8n Code node after the inlined src/*.js bundle. $json, $input, $() etc. are n8n globals.
/* eslint-disable no-undef */
const G = {};

G.config = function () {
  const CFG = __CONFIG__;
  return $input.all().map((i) => ({ json: { ...i.json, _cfg: CFG } }));
};

// per message: normalise, skip rules, bounce recipient, classifier prompt
G.prepare = function () {
  const CFG = $('Config').first().json._cfg;
  const sd = $getWorkflowStaticData('global');
  const msg = normalizeIncoming($json);
  const dec = skipDecision(msg, CFG.own_email, loadSet(sd));
  const rec = msg.internalDate ? new Date(Number(msg.internalDate)) : (msg.date ? new Date(msg.date) : new Date());
  const receivedAt = isNaN(rec) ? new Date() : rec;
  const receivedDate = receivedAt.toISOString().slice(0, 10);
  let contactEmail = msg.from.email; let bounceRecipient = null;
  if (isBounceSender(msg)) { bounceRecipient = extractBounceRecipient(msg.body); if (bounceRecipient) contactEmail = bounceRecipient; }
  msg.body = bodyForModel(msg.body, 3500);
  const weekday = new Date(receivedDate + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  const userPrompt = classifierUserPrompt({ receivedDate, receivedWeekday: weekday, fromName: msg.from.name, fromEmail: msg.from.email, subject: msg.subject, body: msg.body });
  const wanted = [...CATEGORIES.map((c) => 'ai/' + c), 'ai/processed', 'ai/error', 'needs-human'];
  const ctx = {
    skip: dec.skip, skipReason: dec.reason, msg, receivedDate, receivedMs: receivedAt.getTime(), contactEmail, bounceRecipient, t0: Date.now(), wantedLabels: wanted,
    userPrompt, geminiBody: geminiRequest(CLASSIFIER_SYSTEM, userPrompt, { thinkingLevel: CFG.thinking_level }),
    hsContactUrl: contactGetUrl(contactEmail), today: new Date().toISOString().slice(0, 10),
  };
  return { json: { skip: dec.skip, ctx } };
};

G.planLabels = function () {
  const ctx = $('Prepare').first().json.ctx;
  const existing = ($json.labels || []);
  const p = planLabels(existing, ctx.wantedLabels);
  if (p.toCreate.length) return p.toCreate.map((n) => ({ json: { create: true, name: n, body: labelCreateBody(n), map: p.map } }));
  return [{ json: { create: false, map: p.map } }];
};

G.collectLabels = function () {
  const ctx = $('Prepare').first().json.ctx;
  const plan = $('Plan labels').first().json;
  const map = { ...plan.map };
  for (const it of $input.all()) if (it.json && it.json.id && it.json.name) map[it.json.name] = it.json.id;
  ctx.labelMap = map;
  return [{ json: { ctx } }];
};

G.contactState = function () {
  const ctx = $('Collect labels').first().json.ctx;
  const failed = !!$json.error || !$json.id;
  ctx.hs = failed ? { id: null, properties: {}, companyId: null, dealIds: [] } : summarizeContact($json);
  ctx.hsCreateBody = contactCreateBody(ctx.contactEmail, ctx.contactEmail === ctx.msg.from.email ? ctx.msg.from.name : '');
  return { json: { ctx } };
};

G.contactReady = function () {
  let ctx;
  if ($json.ctx) ctx = $json.ctx; // contact already existed
  else {
    ctx = $('Contact state').first().json.ctx;
    if ($json.id) { ctx.hs.id = $json.id; ctx.hs.created = true; } else ctx.hsError = 'contact create failed: ' + JSON.stringify($json.error || $json).slice(0, 300);
  }
  ctx.contact = { id: ctx.hs.id, email: ctx.contactEmail, name: [ctx.hs.properties.firstname, ctx.hs.properties.lastname].filter(Boolean).join(' ') || (ctx.contactEmail === ctx.msg.from.email ? ctx.msg.from.name : '') || ctx.contactEmail };
  ctx.dealsSearchBody = dealsSearchBody(ctx.hs.id || '0');
  return { json: { ctx } };
};

G.lookupDone = function () {
  const CFG = $('Config').first().json._cfg;
  const ctx = $('Contact ready').first().json.ctx;
  const st = findStage($('Get pipelines').first().json, CFG.stage_label, CFG.stage_fallback_label);
  ctx.pipeline = st; // null when the pipelines call failed
  ctx.deals = (($json.results) || []).map((d) => ({ id: d.id, stage: d.properties && d.properties.dealstage }));
  return { json: { ctx } };
};

G.validate1 = function () {
  const ctx = $('Lookup done').first().json.ctx;
  const out = { ok: false, errors: [], raw: null, value: null };
  try {
    if ($json.error) throw new Error('Gemini call failed: ' + JSON.stringify($json.error).slice(0, 300));
    out.raw = geminiText($json);
    const v = validateClassification(parseJsonLoose(out.raw));
    out.ok = v.ok; out.errors = v.errors; out.value = v.value; out.usage = geminiUsage($json);
  } catch (e) { out.errors = [String(e.message || e).slice(0, 300)]; }
  ctx.attempt1 = { ok: out.ok, errors: out.errors, usage: out.usage || null };
  if (!out.ok) {
    const body = JSON.parse(JSON.stringify(ctx.geminiBody));
    body.contents.push({ role: 'model', parts: [{ text: String(out.raw || '{}').slice(0, 1500) }] });
    body.contents.push({ role: 'user', parts: [{ text: classifierRepairPrompt(out.raw || '(no output)', out.errors) }] });
    ctx.repairBody = body;
  }
  return { json: { ok: out.ok, ctx, cls: out.value, cls_source: 'llm' } };
};

G.validate2 = function () {
  const ctx = $('Validate 1').first().json.ctx;
  let cls = null; let source = 'llm-retry'; const errors = [];
  try {
    if ($json.error) throw new Error('Gemini retry failed: ' + JSON.stringify($json.error).slice(0, 300));
    const v = validateClassification(parseJsonLoose(geminiText($json)));
    if (v.ok) cls = v.value; else errors.push(...v.errors);
  } catch (e) { errors.push(String(e.message || e).slice(0, 300)); }
  if (!cls) { cls = rulesClassify(ctx.msg, ctx.receivedDate, parseDateText); source = 'rules'; }
  ctx.attempt2 = { ok: source !== 'rules', errors };
  return { json: { ctx, cls, cls_source: source } };
};

G.decide = function () {
  const CFG = $('Config').first().json._cfg;
  const ctx = $json.ctx; const cls = $json.cls;
  ctx.cls = cls; ctx.cls_source = $json.cls_source; ctx.t_classified = Date.now();
  const st = ctx.pipeline;
  const plan = decide(cls, {
    today: ctx.today, minConfidence: CFG.min_confidence, followUpDays: CFG.follow_up_days,
    stageMeetingRequested: st && st.stageId, closedStageIds: (st && st.closedStageIds) || [], contact: ctx.contact, companyId: ctx.hs.companyId, deals: ctx.deals, messageId: ctx.msg.id,
    companyName: ctx.hs.properties.company || '',
  });
  // interested without a usable pipeline stage cannot create a deal: hand it to a human instead of guessing
  if (plan.deal && !st) { plan.deal = null; plan.labels.push('needs-human'); plan.needsHuman = true; plan.note = 'No HubSpot deal stage found; deal not created.'; }
  if (!ctx.contact.id) { plan.hubspotUnavailable = true; }
  ctx.plan = plan;
  const win = freeBusyWindow(Date.now(), CFG.horizon_days);
  ctx.freeBusyBody = { ...win, timeZone: CFG.timezone, items: [{ id: CFG.calendar_id }] };
  return { json: { ctx } };
};

G.pickSlots = function () {
  const CFG = $('Config').first().json._cfg;
  const ctx = $('Decide').first().json.ctx;
  let busy = []; ctx.slotsError = null;
  if ($json.error || !$json.calendars) ctx.slotsError = 'freeBusy failed: ' + JSON.stringify($json.error || $json).slice(0, 200);
  else busy = (($json.calendars[CFG.calendar_id] || {}).busy) || Object.values($json.calendars)[0] && Object.values($json.calendars)[0].busy || [];
  const slots = ctx.slotsError ? [] : pickSlots(busy, { now: Date.now(), tz: CFG.timezone, workStart: CFG.work_start, workEnd: CFG.work_end, slotMinutes: CFG.slot_minutes, horizonDays: CFG.horizon_days, count: CFG.slots_count, minNoticeHours: CFG.min_notice_hours });
  ctx.slots = slots;
  return { json: { ctx } };
};

G.noSlots = function () {
  const ctx = $('Decide').first().json.ctx; ctx.slots = [];
  return { json: { ctx } };
};

G.buildDraftPrompt = function () {
  const CFG = $('Config').first().json._cfg;
  const ctx = $json.ctx; const cls = ctx.cls; const plan = ctx.plan;
  const extra = {
    signer: CFG.signer_name, firstName: firstName(ctx.msg.from.name, ctx.msg.from.email), kb: CFG.kb,
    slots: (ctx.slots || []).map((s) => s.label), followUp: plan.contactProps.next_follow_up || null, referralName: cls.referral && cls.referral.name,
  };
  ctx.draftExtra = extra;
  const user = draftUserPrompt(plan.draftKind, { summary: cls.summary, question: cls.question, body: ctx.msg.body }, extra);
  ctx.draftBody = geminiRequest(DRAFT_SYSTEM, user, { temperature: 0.3, maxOutputTokens: 1200, thinkingLevel: CFG.thinking_level });
  return { json: { ctx } };
};

G.finishDraft = function () {
  const CFG = $('Config').first().json._cfg;
  const ctx = $('Build draft prompt').first().json.ctx;
  let llm = null; const errs = [];
  try {
    if ($json.error) throw new Error('Gemini draft call failed');
    const v = validateDraft(parseJsonLoose(geminiText($json)));
    if (v.ok) llm = v.value; else errs.push(...v.errors);
  } catch (e) { errs.push(String(e.message || e).slice(0, 200)); }
  const x = ctx.draftExtra;
  const fin = finalizeDraft({ kind: ctx.plan.draftKind, llm, kb: CFG.kb, firstName: x.firstName, signer: x.signer, slots: x.slots, followUp: x.followUp, referralName: x.referralName, prospectText: ctx.msg.body });
  ctx.draft = { ...fin, errors: errs };
  delete ctx.draftBody;
  return { json: { ctx } };
};

G.noDraft = function () {
  const ctx = $json.ctx; ctx.draft = null;
  return { json: { ctx } };
};

// fan out the HubSpot requests (one item per call)
G.planHubspot = function () {
  const ctx = $json.ctx;
  if (ctx.plan.hubspotUnavailable) return [{ json: { ctx, call: { kind: 'noop-get', method: 'GET', url: 'https://api.hubapi.com/crm/v3/pipelines/deals', body: {} } } }];
  const calls = buildHubspotCalls(ctx.plan, ctx.cls, { contact: ctx.contact, companyId: ctx.hs.companyId, today: ctx.today, messageId: ctx.msg.id, pipelineId: ctx.pipeline && ctx.pipeline.pipelineId, source: ctx.cls_source, noteExtra: ctx.plan.note || (ctx.slotsError ? ctx.slotsError : '') || (ctx.draft && ctx.draft.flags.length ? 'Draft flags: ' + ctx.draft.flags.join('; ') : '') });
  return calls.map((call, i) => ({ json: i === 0 ? { ctx, call } : { call } }));
};

// after HubSpot: summarise results and fan out the Gmail requests (draft + labels)
G.collectHubspot = function () {
  const CFG = $('Config').first().json._cfg;
  const planned = $('Plan HubSpot calls').all(); const ctx = planned[0].json.ctx;
  const results = $input.all().map((it, i) => {
    const c = planned[i].json.call; const j = it.json || {};
    const err = j.error ? (j.error.httpCode || j.error.message || 'error') : null;
    const tolerated = c.tolerate409 && String(err).includes('409');
    return { kind: c.kind, ok: !err || tolerated, error: err ? String(typeof err === 'object' ? JSON.stringify(err) : err).slice(0, 200) : null, id: j.id || null };
  }).filter((r) => r.kind !== 'noop-get');
  ctx.hsResults = results;
  ctx.hsFailed = results.filter((r) => !r.ok).length + (ctx.plan.hubspotUnavailable ? 1 : 0);
  const labels = ctx.hsFailed ? [...ctx.plan.labels.filter((l) => l !== 'ai/processed'), 'ai/error'] : ctx.plan.labels;
  const out = [];
  if (ctx.draft && ctx.draft.body) out.push(draftCreateCall(ctx.msg, CFG.own_email, CFG.signer_name, ctx.draft.body));
  const m = modifyLabelsCall(ctx.msg.id, labels, ctx.labelMap); ctx.missingLabels = m.missing; out.push(m.call);
  return out.map((call, i) => ({ json: i === 0 ? { ctx, call } : { call } }));
};

G.finish = function () {
  const planned = $('Collect HubSpot').all(); const ctx = planned[0].json.ctx; const sd = $getWorkflowStaticData('global');
  const gm = $input.all().map((it, i) => { const c = planned[i].json.call; const j = it.json || {}; const err = j.error ? (j.error.httpCode || j.error.message || 'error') : null; return { kind: c.kind, ok: !err, error: err ? String(typeof err === 'object' ? JSON.stringify(err) : err).slice(0, 200) : null, id: j.id || null }; });
  const failed = ctx.hsFailed + gm.filter((r) => !r.ok).length;
  if (!failed) markProcessed(sd, ctx.msg.id);
  const now = Date.now();
  return [{ json: {
    messageId: ctx.msg.id, threadId: ctx.msg.threadId, from: ctx.msg.from.email, contactEmail: ctx.contactEmail, category: ctx.cls.category, confidence: ctx.cls.confidence, source: ctx.cls_source, route: ctx.plan.route,
    labels: ctx.plan.labels, draft: ctx.draft ? { source: ctx.draft.source, flags: ctx.draft.flags } : null, slots: (ctx.slots || []).length, hs: ctx.hsResults, gmail: gm, failed,
    processing_ms: now - ctx.t0, since_received_ms: ctx.receivedMs ? now - ctx.receivedMs : null, llm_usage: ctx.attempt1 && ctx.attempt1.usage,
  } }];
};

G.runSummary = function () {
  const done = $input.all().map((i) => i.json).filter((j) => j.messageId); // done output = every item fed back into the loop
  const bad = done.filter((d) => d.failed);
  if (bad.length) throw new Error(`Inbox agent: ${bad.length} of ${done.length} message(s) had failed steps: ` + bad.map((b) => `${b.messageId} (${[...b.hs.filter((x) => !x.ok), ...b.gmail.filter((x) => !x.ok)].map((x) => x.kind + ': ' + x.error).join('; ')})`).join(' | '));
  return [{ json: { processed: done.length } }];
};

G.devUnpack = function () {
  return ($json.body.messages || []).map((m) => ({ json: m }));
};

module.exports = G;
