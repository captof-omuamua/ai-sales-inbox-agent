// HubSpot CRM request builders (API v3 paths; if HubSpot retires them, change HS_PATHS only).
const HS_BASE = 'https://api.hubapi.com';
const HS_PATHS = { contacts: '/crm/v3/objects/contacts', companies: '/crm/v3/objects/companies', deals: '/crm/v3/objects/deals', tasks: '/crm/v3/objects/tasks', notes: '/crm/v3/objects/notes', pipelines: '/crm/v3/pipelines/deals', properties: '/crm/v3/properties' };
const ASSOC = { contact_to_company: 1, deal_to_contact: 3, note_to_contact: 202, task_to_contact: 204, note_to_deal: 214, task_to_deal: 216 };
const CONTACT_PROPS = ['email', 'firstname', 'lastname', 'company', 'reply_category', 'last_reply_summary', 'next_follow_up', 'do_not_contact', 'opener_line', 'opener_evidence', 'email_invalid'];
const assoc = (toId, typeId) => ({ to: { id: String(toId) }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: typeId }] });

function contactGetUrl(email) { return `${HS_BASE}${HS_PATHS.contacts}/${encodeURIComponent(email)}?idProperty=email&properties=${CONTACT_PROPS.join(',')}&associations=companies,deals`; }
function splitName(full, email) {
  const n = String(full || '').replace(/[",]/g, '').trim();
  if (n && !n.includes('@')) { const p = n.split(/\s+/); return { firstname: p[0], lastname: p.slice(1).join(' ') }; }
  const local = String(email || '').split('@')[0].split(/[._+-]/)[0];
  return { firstname: local ? local[0].toUpperCase() + local.slice(1) : '', lastname: '' };
}
function contactCreateBody(email, fullName, extra) { return { properties: { email, ...splitName(fullName, email), ...(extra || {}) } }; }
function dealsSearchBody(contactId) {
  return { filterGroups: [{ filters: [{ propertyName: 'associations.contact', operator: 'EQ', value: String(contactId) }] }], properties: ['dealname', 'dealstage', 'pipeline'], limit: 20 };
}
function dueIso(today, days) { const d = new Date(today + 'T09:00:00Z'); d.setUTCDate(d.getUTCDate() + (days || 1)); return d.toISOString(); }

/**
 * Build the ordered HubSpot calls for one processed message. Every item: {kind, method, url, body}.
 * c: {contact:{id,email,name}, companyId, today, messageId, threadId, pipelineId, noteExtra}; plan from routing.decide; cls from the classifier
 */
function buildHubspotCalls(plan, cls, c) {
  const calls = []; const cid = c.contact.id;
  const props = {};
  for (const [k, v] of Object.entries(plan.contactProps)) if (v !== undefined && v !== null) props[k] = String(v);
  calls.push({ kind: 'contact_update', method: 'PATCH', url: `${HS_BASE}${HS_PATHS.contacts}/${cid}`, body: { properties: props } });
  if (plan.deal && plan.deal.action === 'create') {
    calls.push({ kind: 'deal_create', method: 'POST', url: `${HS_BASE}${HS_PATHS.deals}`, body: { properties: { dealname: plan.deal.name, dealstage: plan.deal.stage, ...(c.pipelineId ? { pipeline: c.pipelineId } : {}) }, associations: [assoc(cid, ASSOC.deal_to_contact)] } });
  } else if (plan.deal && plan.deal.action === 'move') {
    calls.push({ kind: 'deal_move', method: 'PATCH', url: `${HS_BASE}${HS_PATHS.deals}/${plan.deal.id}`, body: { properties: { dealstage: plan.deal.stage } } });
  }
  if (plan.referral) {
    const nm = splitName(plan.referral.name, plan.referral.email);
    calls.push({ kind: 'referral_contact', method: 'POST', url: `${HS_BASE}${HS_PATHS.contacts}`, body: { properties: { email: plan.referral.email, ...nm, lifecyclestage: 'lead' }, associations: c.companyId ? [assoc(c.companyId, ASSOC.contact_to_company)] : [] }, tolerate409: true });
  }
  if (plan.task) {
    calls.push({ kind: 'task_create', method: 'POST', url: `${HS_BASE}${HS_PATHS.tasks}`, body: { properties: { hs_task_subject: plan.task.subject, hs_task_body: `${plan.task.body}\n[msg:${c.messageId}]`, hs_task_status: 'NOT_STARTED', hs_task_priority: 'MEDIUM', hs_task_type: 'TODO', hs_timestamp: dueIso(c.today, plan.task.dueDays) }, associations: [assoc(cid, ASSOC.task_to_contact)] } });
  }
  const noteLines = [`<b>AI inbox agent</b>: ${cls.category} (confidence ${Number(cls.confidence).toFixed(2)}, ${c.source || 'llm'})`, escHtml(cls.summary)];
  if (plan.followUpSource) noteLines.push(`Next follow-up: ${plan.contactProps.next_follow_up} (${plan.followUpSource})`);
  if (plan.needsHuman) noteLines.push('Routed to a human: label needs-human.');
  if (c.noteExtra) noteLines.push(escHtml(c.noteExtra));
  noteLines.push(`[msg:${c.messageId}]`);
  calls.push({ kind: 'note_create', method: 'POST', url: `${HS_BASE}${HS_PATHS.notes}`, body: { properties: { hs_note_body: noteLines.join('<br>'), hs_timestamp: new Date(`${c.today}T09:00:00Z`).toISOString() }, associations: [assoc(cid, ASSOC.note_to_contact)] } });
  return calls;
}
function escHtml(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
// find the stage id by label in a pipelines response ({results:[{id,label,stages:[{id,label}]}]})
function findStage(pipelinesResp, label, fallbackLabel) {
  const want = String(label).toLowerCase(); const fb = String(fallbackLabel || '').toLowerCase();
  for (const p of (pipelinesResp && pipelinesResp.results) || []) {
    const stages = p.stages || [];
    const hit = stages.find((s) => String(s.label).toLowerCase() === want) || (fb && stages.find((s) => String(s.label).toLowerCase() === fb));
    if (hit) return { pipelineId: p.id, stageId: hit.id, label: hit.label, exact: String(hit.label).toLowerCase() === want, closedStageIds: stages.filter((s) => /closed/i.test(s.label) || (s.metadata && String(s.metadata.isClosed) === 'true')).map((s) => s.id) };
  }
  return null;
}
// Reduce the contact GET response to what the workflow needs.
function summarizeContact(resp) {
  const r = resp || {}; const a = r.associations || {};
  const ids = (k) => ((a[k] && a[k].results) || []).map((x) => x.id);
  return { id: r.id || null, properties: r.properties || {}, companyId: ids('companies')[0] || null, dealIds: ids('deals') };
}

module.exports = { HS_BASE, HS_PATHS, ASSOC, CONTACT_PROPS, contactGetUrl, splitName, contactCreateBody, dealsSearchBody, buildHubspotCalls, findStage, summarizeContact, escHtml };
