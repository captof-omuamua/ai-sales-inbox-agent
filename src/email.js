// Inbound message normalisation, skip rules, bounce parsing and RFC 822 building.
function addrOf(v) {
  if (!v) return { name: '', email: '' };
  if (typeof v === 'string') { const m = v.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/); return m ? { name: m[1].trim(), email: m[2].trim().toLowerCase() } : { name: '', email: v.trim().toLowerCase() }; }
  if (Array.isArray(v)) return addrOf(v[0]);
  if (v.value) return addrOf(v.value);
  if (v.address) return { name: v.name || '', email: String(v.address).toLowerCase() };
  if (v.text) return addrOf(v.text);
  return { name: '', email: '' };
}
function headerMap(item) {
  const h = {};
  const hs = item.headers;
  if (hs && !Array.isArray(hs)) for (const [k, v] of Object.entries(hs)) h[k.toLowerCase()] = typeof v === 'string' ? v : (v && v.text) || (Array.isArray(v) ? v.join(', ') : String(v));
  const arr = Array.isArray(hs) ? hs : (item.payload && item.payload.headers) || [];
  for (const x of arr) if (x && x.name) h[String(x.name).toLowerCase()] = x.value;
  return h;
}
function htmlToText(html) {
  return String(html || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|tr|li)>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n\n').trim();
}
// Accepts the Gmail Trigger output in "simple" or full (parsed MIME) shape and returns one flat structure.
function normalizeIncoming(item) {
  const h = headerMap(item);
  const from = addrOf(item.from || h.from || item.From);
  const to = addrOf(item.to || h.to || item.To);
  const text = item.text || item.textPlain || (item.html ? htmlToText(item.html) : '') || item.snippet || '';
  return {
    id: item.id, threadId: item.threadId, labelIds: item.labelIds || [],
    from, to,
    subject: item.subject || h.subject || item.Subject || '',
    body: String(text),
    messageId: item.messageId || h['message-id'] || '',
    references: item.references || h.references || '',
    date: item.date || h.date || '',
    internalDate: item.internalDate || null,
    headers: h,
  };
}

const NOREPLY_RE = /^(no[-_.]?reply|do[-_.]?not[-_.]?reply|donotreply|notifications?|notify|alerts?|newsletter|mailer|bounce[s]?\+)/i;
const DSN_SENDER_RE = /^(mailer-daemon|postmaster|mail delivery subsystem)/i;
function isBounceSender(msg) { return DSN_SENDER_RE.test(msg.from.email.split('@')[0]) || DSN_SENDER_RE.test(msg.from.name || ''); }

/**
 * Decide whether to ignore a message. Returns { skip, reason }.
 *  - own mail: sender is the mailbox itself
 *  - bulk / list / marketing: Precedence bulk|list|junk, List-Unsubscribe, List-Id, X-Campaign style headers, no-reply senders
 *  - machine mail that is NOT a reply: Auto-Submitted: auto-generated or auto-notified (RFC 3834)
 *  - already processed: ai/processed label present, or id in the processed set
 * Deliberately NOT skipped: Auto-Submitted: auto-replied (out-of-office) and delivery-status notifications (bounces),
 * because the agent turns those into follow-up dates and invalid-email flags.
 */
function skipDecision(msg, own, processedSet) {
  const h = msg.headers || {};
  const ownList = (Array.isArray(own) ? own : [own]).filter(Boolean).map((s) => s.toLowerCase());
  if (ownList.includes(msg.from.email)) return { skip: true, reason: 'own-mail' };
  if (msg.labelIds.includes('SENT') || msg.labelIds.includes('DRAFT')) return { skip: true, reason: 'own-mail' };
  if (processedSet && msg.id && processedSet.has && processedSet.has('gmail:' + msg.id)) return { skip: true, reason: 'already-processed' };
  const prec = String(h.precedence || '').toLowerCase();
  if (/(bulk|list|junk)/.test(prec)) return { skip: true, reason: 'bulk' };
  if (h['list-unsubscribe'] || h['list-id'] || h['x-campaign'] || h['x-mailchimp-id']) return { skip: true, reason: 'bulk' };
  const auto = String(h['auto-submitted'] || '').toLowerCase();
  const bounceish = isBounceSender(msg);
  if (auto && auto !== 'no' && !/auto-replied/.test(auto) && !bounceish) return { skip: true, reason: 'auto-generated' };
  if (String(h['x-auto-response-suppress'] || '').toLowerCase().includes('all') && !/auto-replied/.test(auto) && !bounceish) return { skip: true, reason: 'auto-generated' };
  if (NOREPLY_RE.test(msg.from.email.split('@')[0]) && !bounceish) return { skip: true, reason: 'no-reply-sender' };
  return { skip: false, reason: null };
}

// Extract the failed recipient from a bounce / NDR body (Gmail, Microsoft 365, Postfix, generic).
function extractBounceRecipient(body) {
  const t = String(body || '');
  const pats = [
    /Final-Recipient:\s*rfc822;\s*([^\s<>;]+@[^\s<>;]+)/i,
    /Original-Recipient:\s*rfc822;\s*([^\s<>;]+@[^\s<>;]+)/i,
    /wasn['’]t delivered to\s+<?([^\s<>]+@[^\s<>]+)>?[\s.,]/i,
    /Delivery to the following recipient[s]? (?:has |have )?(?:failed|been delayed)[^\n]*\n+\s*<?([^\s<>]+@[^\s<>]+)>?\s/i,
    /Your message to\s+<?([^\s<>]+@[^\s<>]+)>?\s+(?:couldn|could not|was not|has not)/i,
    /<([^\s<>]+@[^\s<>]+)>:\s*(?:host|User|Recipient|mailbox)/i,
    /(?:to|for)\s+<?([^\s<>@]+@[^\s<>]+)>?\s*(?:\(|:)?\s*\n?\s*(?:550|551|552|553|554|5\.\d\.\d|user unknown|mailbox)/i,
    /\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/,
  ];
  for (const p of pats) { const m = t.match(p); if (m) return m[1].replace(/[.,;:>]+$/, '').toLowerCase(); }
  return null;
}

// Trim the model input: reply text first, then the quoted thread (shortened). Keeps token use bounded.
function bodyForModel(body, maxChars) {
  const max = maxChars || 3500;
  let s = String(body || '').replace(/\r\n/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return s.length > max ? s.slice(0, max) + '\n[...truncated]' : s;
}

// ------------------------------------------------------------------ RFC 822 / base64url
function b64url(buf) { return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function mimeWord(s) { return /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`; }
function fmtAddr(name, email) { return name ? `${/^[\x20-\x7e]*$/.test(name) ? `"${name.replace(/"/g, '')}"` : mimeWord(name)} <${email}>` : email; }
function wrap76(s) { return s.replace(/(.{76})/g, '$1\r\n'); }
/**
 * Build a raw RFC 822 message. opts: {from:{name,email}, to:{name,email}|[...], subject, text, html, inReplyTo, references,
 * date (Date), messageId, headers:{...}}  Returns the plain string; use b64url(Buffer.from(raw)) for the Gmail API.
 */
function buildRaw(opts) {
  const to = (Array.isArray(opts.to) ? opts.to : [opts.to]).map((a) => fmtAddr(a.name, a.email)).join(', ');
  const lines = [];
  if (opts.from) lines.push(`From: ${fmtAddr(opts.from.name, opts.from.email)}`);
  lines.push(`To: ${to}`);
  lines.push(`Subject: ${mimeWord(String(opts.subject || '').replace(/[\r\n]+/g, ' '))}`);
  lines.push(`Date: ${(opts.date || new Date()).toUTCString().replace('GMT', '+0000')}`);
  if (opts.messageId) lines.push(`Message-ID: ${opts.messageId}`);
  if (opts.inReplyTo) lines.push(`In-Reply-To: ${opts.inReplyTo}`);
  if (opts.references) lines.push(`References: ${opts.references}`);
  for (const [k, v] of Object.entries(opts.headers || {})) lines.push(`${k}: ${String(v).replace(/[\r\n]+/g, ' ')}`);
  lines.push('MIME-Version: 1.0');
  const body = String(opts.text || '').replace(/\r?\n/g, '\r\n');
  if (opts.html) {
    const bd = 'bnd_' + Buffer.from(String(opts.subject || 'x') + body.length).toString('hex').slice(0, 16);
    lines.push(`Content-Type: multipart/alternative; boundary="${bd}"`, '');
    lines.push(`--${bd}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', wrap76(Buffer.from(body, 'utf8').toString('base64')));
    lines.push(`--${bd}`, 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', wrap76(Buffer.from(opts.html, 'utf8').toString('base64')), `--${bd}--`, '');
    return lines.join('\r\n');
  }
  lines.push('Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', wrap76(Buffer.from(body, 'utf8').toString('base64')), '');
  return lines.join('\r\n');
}
function replySubject(subject) { const s = String(subject || '').trim(); return /^(re|aw|sv|antw)\s*:/i.test(s) ? s : `Re: ${s || '(no subject)'}`; }
function firstName(name, email) {
  const n = String(name || '').replace(/[",]/g, '').trim();
  if (n && !/@/.test(n)) return n.split(/\s+/)[0];
  return String(email || '').split('@')[0].split(/[._+-]/)[0].replace(/^./, (c) => c.toUpperCase());
}

module.exports = { addrOf, headerMap, htmlToText, normalizeIncoming, isBounceSender, skipDecision, extractBounceRecipient, bodyForModel, b64url, mimeWord, fmtAddr, buildRaw, replySubject, firstName };
