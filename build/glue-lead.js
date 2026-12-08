// Code-node bodies for workflow 01 (lead prep).
/* eslint-disable no-undef */
const G = {};
G.config = function () {
  const CFG = __CONFIG__;
  const inb = (($input.first() || {}).json || {}).body || {}; // POST /webhook/lead-prep-run {"input_csv":"data/leads_sample.csv"} runs a smaller list
  if (typeof inb.input_csv === 'string' && /^data[/][A-Za-z0-9_.-]+[.]csv$/.test(inb.input_csv) && !inb.input_csv.includes('..')) CFG.input_csv = inb.input_csv;
  CFG.command = `uv run --project ${CFG.lead_verify_project} lead-verify clean ${CFG.input_csv} -o ${CFG.verify_out_dir}${CFG.offline ? ' --offline' : ''}`;
  CFG.cleaned_csv = `${CFG.verify_out_dir}/${CFG.input_csv.split('/').pop().replace(/\.csv$/i, '')}_clean.csv`;
  return [{ json: { _cfg: CFG } }];
};
G.keepValid = function () {
  const CFG = $('Config').first().json._cfg;
  const kept = []; const dropped = [];
  for (const it of $input.all()) {
    const r = {}; for (const [k, v] of Object.entries(it.json)) r[k.replace(/^﻿/, '')] = v;
    const k = keepLeadRow(r, CFG.allow_placeholder_domains);
    if (k.keep) kept.push({ first_name: r.first_name, last_name: r.last_name, email: String(r.email || '').toLowerCase(), company: r.company, title: r.title, website: r.website, domain: domainOf(r.website), verify_status: r.status, verify_codes: r.issue_codes, verify_why: k.why });
    else dropped.push({ email: r.email, company: r.company, why: k.why });
  }
  if (CFG.max_companies) kept.splice(CFG.max_companies);
  return kept.map((l, i) => ({ json: { ...l, _dropped: i === 0 ? dropped : undefined, _total_rows: i === 0 ? $input.all().length : undefined } }));
};
G.robotsDecision = function () {
  const CFG = $('Config').first().json._cfg; const lead = $('Loop over companies').first().json;
  const status = Number($json.statusCode || 0); const text = typeof $json.data === 'string' ? $json.data : '';
  const allowed = status >= 200 && status < 300 ? robotsAllows(text, '/', CFG.user_agent) : true;
  return { json: { ctx: { lead: { ...lead, _dropped: undefined }, allowed, robotsStatus: status || null, t0: Date.now() } } };
};
G.noPage = function () {
  const ctx = $json.ctx; ctx.pageText = ''; ctx.pageStatus = null; ctx.skippedBecause = ctx.allowed ? 'no-readable-text' : 'robots.txt disallows';
  ctx.result = gateOpener(null, '', ctx.lead.first_name, ctx.lead.company);
  return { json: { ctx } };
};
G.extractText = function () {
  const CFG = $('Config').first().json._cfg; const ctx = $('Robots decision').first().json.ctx;
  ctx.pageStatus = Number($json.statusCode || 0) || null;
  ctx.pageText = ctx.pageStatus && ctx.pageStatus < 400 && typeof $json.data === 'string' ? extractReadableText($json.data, CFG.max_page_chars) : '';
  ctx.hasText = ctx.pageText.length >= 80;
  ctx.geminiBody = geminiRequest(OPENER_SYSTEM, openerUserPrompt(ctx.lead.company, ctx.lead.domain, ctx.pageText), { temperature: 0.2, maxOutputTokens: 600, thinkingLevel: CFG.thinking_level });
  return { json: { ctx } };
};
G.gate = function () {
  const ctx = $('Extract text').first().json.ctx; delete ctx.geminiBody;
  let opener = null; let err = null;
  try { if ($json.error) throw new Error('Gemini call failed'); const v = validateOpener(parseJsonLoose(geminiText($json))); if (v.ok) opener = v.value; else err = v.errors.join('; '); } catch (e) { err = String(e.message).slice(0, 200); }
  ctx.llmError = err; ctx.usage = geminiUsage($json);
  ctx.result = gateOpener(opener, ctx.pageText, ctx.lead.first_name, ctx.lead.company);
  ctx.rawOpener = opener;
  return { json: { ctx } };
};
G.companyPlan = function () {
  const ctx = $json.ctx;
  const props = { name: ctx.lead.company, domain: ctx.lead.domain };
  ctx.companyProps = props;
  ctx.companySearch = { filterGroups: [{ filters: [{ propertyName: 'domain', operator: 'EQ', value: ctx.lead.domain }] }], properties: ['name', 'domain'], limit: 1 };
  return { json: { ctx } };
};
G.upsertCompanyPlan = function () {
  const ctx = $('Company plan').first().json.ctx; const hit = ($json.results || [])[0];
  ctx.companyExisting = hit ? hit.id : null;
  ctx.companyCall = hit ? { method: 'PATCH', url: `${HS_BASE}${HS_PATHS.companies}/${hit.id}`, body: { properties: ctx.companyProps } } : { method: 'POST', url: `${HS_BASE}${HS_PATHS.companies}`, body: { properties: ctx.companyProps } };
  return { json: { ctx } };
};
G.contactPlan = function () {
  const ctx = $('Upsert company plan').first().json.ctx;
  ctx.companyId = $json.id || ctx.companyExisting || null; ctx.companyError = ctx.companyId ? null : JSON.stringify($json.error || $json).slice(0, 200);
  const r = ctx.result;
  const properties = { email: ctx.lead.email, firstname: ctx.lead.first_name, lastname: ctx.lead.last_name, jobtitle: ctx.lead.title, company: ctx.lead.company, website: ctx.lead.website, opener_line: r.opener, opener_evidence: r.generic ? `[generic opener: ${r.flag}]` : r.evidence_quote };
  ctx.contactBody = { inputs: [{ idProperty: 'email', id: ctx.lead.email, properties }] };
  return { json: { ctx } };
};
G.assocPlan = function () {
  const ctx = $('Contact plan').first().json.ctx;
  const res = ($json.results || [])[0];
  ctx.contactId = res ? res.id : null; ctx.contactNew = res ? !!res.new : null; ctx.contactError = res ? null : JSON.stringify($json.error || $json).slice(0, 200);
  ctx.assocUrl = ctx.contactId && ctx.companyId ? `${HS_BASE}/crm/v4/objects/contact/${ctx.contactId}/associations/default/company/${ctx.companyId}` : `${HS_BASE}/crm/v3/pipelines/deals`;
  ctx.assocMethod = ctx.contactId && ctx.companyId ? 'PUT' : 'GET';
  return { json: { ctx } };
};
G.record = function () {
  const ctx = $('Association plan').first().json.ctx; const r = ctx.result;
  const ok = !!ctx.contactId && !!ctx.companyId && ctx.assocMethod === 'PUT' && !$json.error;
  return { json: { row: { company: ctx.lead.company, domain: ctx.lead.domain, first_name: ctx.lead.first_name, last_name: ctx.lead.last_name, email: ctx.lead.email, opener: r.opener, angle: r.angle, confidence: r.confidence, evidence_quote: r.evidence_quote, generic: r.generic, flag: r.flag || '', robots_status: ctx.robotsStatus, robots_allowed: ctx.allowed, page_status: ctx.pageStatus, page_chars: (ctx.pageText || '').length, hubspot_company_id: ctx.companyId, hubspot_contact_id: ctx.contactId, hubspot_ok: ok, hubspot_error: ctx.companyError || ctx.contactError || ($json.error ? JSON.stringify($json.error).slice(0, 120) : ''), tokens_in: (ctx.usage || {}).input || 0, tokens_out: (ctx.usage || {}).output || 0 } } };
};
G.export = function () {
  const rows = $input.all().map((i) => i.json.row).filter(Boolean); // the loop's done output carries every item that was fed back
  const kept = $('Keep valid rows').all(); const first = kept[0] ? kept[0].json : {};
  const cols = Object.keys(rows[0] || { company: '' });
  const summary = { generated_at: new Date().toISOString(), csv_rows_in: first._total_rows || null, kept_after_lead_verify: kept.length, dropped_by_lead_verify: first._dropped || [], processed: rows.length, with_specific_opener: rows.filter((r) => !r.generic).length, generic_fallback: rows.filter((r) => r.generic).length, flags: rows.reduce((a, r) => (r.flag ? ((a[r.flag] = (a[r.flag] || 0) + 1), a) : a), {}), hubspot_ok: rows.filter((r) => r.hubspot_ok).length };
  return [{ json: { name: 'leads_prepared.csv', text: toCsv(rows, cols) } }, { json: { name: 'leads_prepared.json', text: JSON.stringify({ summary, rows }, null, 2) } }];
};
module.exports = G;
