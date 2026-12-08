// Lead prep helpers: robots.txt, readable-text extraction, opener quality gate, CSV helpers.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', copy: '©' };
function decodeEntities(s) {
  return s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&([a-z]+);/gi, (m, n) => (ENT[n.toLowerCase()] !== undefined ? ENT[n.toLowerCase()] : m));
}
/** Readable text from homepage HTML: drops script/style/nav/footer/svg/forms, keeps headings and paragraphs, title and meta description. */
function extractReadableText(html, maxChars) {
  let h = String(html || '');
  const title = (h.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
  const meta = (h.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i) || h.match(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i) || [])[1] || '';
  h = h.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(head|script|style|noscript|svg|nav|footer|form|iframe|template|select|button)\b[\s\S]*?<\/\1>/gi, ' ');
  h = h.replace(/<\/(p|div|section|article|li|h[1-6]|tr|header|main|ul|ol|blockquote)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ');
  const lines = decodeEntities(h).split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l.length > 2);
  // drop obvious boilerplate and exact repeats
  const seen = new Set(); const kept = [];
  for (const l of lines) { const k = l.toLowerCase(); if (seen.has(k) || /^(skip to|menu|log ?in|sign ?(in|up)|cookie|accept|©|all rights reserved)/i.test(l)) continue; seen.add(k); kept.push(l); }
  const head = [decodeEntities(title).replace(/\s+/g, ' ').trim(), decodeEntities(meta).replace(/\s+/g, ' ').trim()].filter(Boolean);
  const text = [...head, ...kept].join('\n');
  return text.length > (maxChars || 6000) ? text.slice(0, maxChars || 6000) : text;
}

/** Minimal robots.txt evaluation (RFC 9309 subset): longest matching rule wins, Allow wins ties, '*' and '$' supported. */
function robotsAllows(robotsTxt, path, agent) {
  const ua = String(agent || '*').toLowerCase();
  const groups = []; let cur = null; let lastWasAgent = false;
  for (const raw of String(robotsTxt || '').split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim(); if (!line) continue;
    const i = line.indexOf(':'); if (i < 0) continue;
    const k = line.slice(0, i).trim().toLowerCase(); const v = line.slice(i + 1).trim();
    if (k === 'user-agent') { if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(v.toLowerCase()); lastWasAgent = true; }
    else { lastWasAgent = false; if (cur && (k === 'allow' || k === 'disallow')) cur.rules.push({ allow: k === 'allow', pattern: v }); }
  }
  const specific = groups.filter((g) => g.agents.some((a) => a !== '*' && ua.includes(a)));
  const use = specific.length ? specific : groups.filter((g) => g.agents.includes('*'));
  let best = null;
  for (const g of use) for (const r of g.rules) {
    if (!r.pattern) continue;
    const re = new RegExp('^' + r.pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(path)) { const len = r.pattern.length; if (!best || len > best.len || (len === best.len && r.allow)) best = { len, allow: r.allow }; }
  }
  return best ? best.allow : true;
}

function normText(s) {
  return String(s).toLowerCase().replace(/[‘’‚‛`´]/g, "'").replace(/[“”„]/g, '"').replace(/[–—−]/g, '-').replace(/…/g, '...').replace(/\s+/g, ' ').trim();
}
function wordCount(s) { return String(s).trim().split(/\s+/).filter(Boolean).length; }
// The quote must appear verbatim (after whitespace / quote / dash normalisation) in the page text.
function quoteInText(quote, pageText) {
  const q = normText(quote).replace(/^["'.]+|["'.]+$/g, '').replace(/\.{3}$/, '').trim();
  if (q.length < 12 || wordCount(q) < 3) return false;
  return normText(pageText).includes(q);
}
function genericOpener(firstName, company) {
  return `Hi ${firstName || 'there'}, I came across ${company || 'your company'} and wanted to ask how you currently handle replies to your outbound emails.`;
}
/**
 * Quality gate. opener: validated {opener,angle,confidence,evidence_quote} or null (model failed / page missing).
 * Returns {opener, angle, confidence, evidence_quote, generic:boolean, flag:string|null}
 */
function gateOpener(opener, pageText, firstName, company) {
  const gen = (flag) => ({ opener: genericOpener(firstName, company), angle: 'generic', confidence: 0, evidence_quote: '', generic: true, flag });
  if (!pageText || pageText.length < 80) return gen('no-page-text');
  if (!opener) return gen('llm-failed');
  if (wordCount(opener.opener) > 30) return gen('opener-over-30-words');
  if (!opener.evidence_quote) return gen('no-evidence-quote');
  if (!quoteInText(opener.evidence_quote, pageText)) return gen('evidence-not-in-page');
  return { ...opener, generic: false, flag: null };
}

// ---- CSV (RFC 4180 subset) for export
function csvEscape(v) { const s = v == null ? '' : String(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function toCsv(rows, columns) { const cols = columns || Object.keys(rows[0] || {}); return [cols.join(','), ...rows.map((r) => cols.map((c) => csvEscape(r[c])).join(','))].join('\n') + '\n'; }
function parseCsv(text) {
  const rows = []; let row = []; let f = ''; let q = false; const s = String(text).replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; } else if (ch === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (ch !== '\r') f += ch;
  }
  if (f.length || row.length) { row.push(f); rows.push(row); }
  const head = rows.shift() || [];
  return rows.filter((r) => r.some((x) => x !== '')).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] === undefined ? '' : r[i]])));
}
function domainOf(urlOrDomain) { return String(urlOrDomain || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].trim(); }

// lead-verify output row -> keep? Valid rows are kept. In placeholder mode a row whose ONLY problems are the reserved
// example.* domain, the resulting website mismatch and a merged duplicate is kept too (the demo contacts are fictional).
const PLACEHOLDER_OK = ['reserved_domain', 'domain_mismatch', 'merged_duplicate'];
function keepLeadRow(row, allowPlaceholder) {
  const status = String(row.status || '').toLowerCase();
  if (status === 'valid') return { keep: true, why: 'valid' };
  const codes = String(row.issue_codes || '').split(';').map((s) => s.trim()).filter(Boolean);
  if (allowPlaceholder && status === 'invalid' && codes.includes('reserved_domain') && codes.every((c) => PLACEHOLDER_OK.includes(c))) return { keep: true, why: 'placeholder-domain' };
  return { keep: false, why: `${status}: ${codes.join(',') || row.reasons || ''}` };
}

module.exports = { decodeEntities, extractReadableText, robotsAllows, normText, wordCount, quoteInText, genericOpener, gateOpener, csvEscape, toCsv, parseCsv, domainOf, keepLeadRow };
