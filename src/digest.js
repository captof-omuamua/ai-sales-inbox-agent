// Daily digest: counts per category + hot leads with links, rendered as text and HTML.
const { CATEGORIES } = require('./schema');
const { escHtml } = require('./hubspot');

function hubspotContactLink(portalId, contactId) { return portalId ? `https://app.hubspot.com/contacts/${portalId}/record/0-1/${contactId}` : null; }
function gmailThreadLink(threadId) { return `https://mail.google.com/mail/u/0/#inbox/${threadId}`; }
function emptyCounts() { return Object.fromEntries(CATEGORIES.map((c) => [c, 0])); }
// counts from a list of {category} or from per-label message lists {category: [ids]}
function countByCategory(labelResults) {
  const out = emptyCounts();
  for (const [cat, n] of Object.entries(labelResults || {})) if (cat in out) out[cat] = Array.isArray(n) ? n.length : Number(n) || 0;
  return out;
}
function buildDigest(d) {
  const total = Object.values(d.counts).reduce((a, b) => a + b, 0);
  const lines = [`AI inbox digest for ${d.date}`, `${total} replies processed in the last 24 hours (${d.needsHuman || 0} need a human).`, '', 'By category:'];
  for (const c of CATEGORIES) lines.push(`  ${c.padEnd(14)} ${d.counts[c]}`);
  lines.push('', `Hot leads (${d.hot.length}):`);
  if (!d.hot.length) lines.push('  none in the last 24 hours');
  for (const h of d.hot) lines.push(`  - ${h.name || h.email} (${h.company || 'no company'}): ${h.summary || ''}\n    ${h.link || ''}`);
  const row = (c) => `<tr><td style="padding:4px 14px 4px 0;font-family:monospace">${c}</td><td style="text-align:right;font-weight:600">${d.counts[c]}</td></tr>`;
  const html = `<div style="font-family:Inter,Arial,sans-serif;color:#0F1A30;max-width:560px"><h2 style="margin:0 0 4px">AI inbox digest</h2><p style="color:#61687B;margin:0 0 16px">${escHtml(d.date)}: ${total} replies in the last 24 hours, ${d.needsHuman || 0} need a human.</p>
<table style="border-collapse:collapse">${CATEGORIES.map(row).join('')}</table><h3 style="margin:20px 0 6px">Hot leads (${d.hot.length})</h3>${d.hot.length ? '<ul style="padding-left:18px">' + d.hot.map((h) => `<li>${h.link ? `<a href="${escHtml(h.link)}">${escHtml(h.name || h.email)}</a>` : escHtml(h.name || h.email)} (${escHtml(h.company || 'no company')}): ${escHtml(h.summary || '')}${h.thread ? ` <a href="${escHtml(h.thread)}">thread</a>` : ''}</li>`).join('') + '</ul>' : '<p>None in the last 24 hours.</p>'}</div>`;
  return { subject: `[AI inbox] ${d.date}: ${total} replies, ${d.hot.length} hot`, text: lines.join('\n'), html };
}
module.exports = { hubspotContactLink, gmailThreadLink, emptyCounts, countByCategory, buildDigest };
