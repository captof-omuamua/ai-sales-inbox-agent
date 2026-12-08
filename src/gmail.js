// Gmail API request builders (users.labels, users.drafts, users.messages). Authentication is done by the n8n credential.
const { b64url, buildRaw, replySubject } = require('./email');
const GM = 'https://gmail.googleapis.com/gmail/v1/users/me';

// Plan label creation. existing: Gmail labels list [{id,name}], wanted: names. Returns {map name->id for existing, toCreate[]}
function planLabels(existing, wanted) {
  const map = {}; for (const l of existing || []) map[l.name] = l.id;
  return { map, toCreate: wanted.filter((n) => !map[n]) };
}
function labelCreateBody(name) { return { name, labelListVisibility: 'labelShow', messageListVisibility: 'show' }; }
function modifyLabelsCall(messageId, names, map) {
  const ids = [...new Set(names.map((n) => map[n]).filter(Boolean))];
  const missing = names.filter((n) => !map[n]);
  return { call: { kind: 'labels_modify', method: 'POST', url: `${GM}/messages/${messageId}/modify`, body: { addLabelIds: ids } }, missing };
}
// Reply draft inside the original thread (In-Reply-To / References so Gmail keeps the conversation together).
function draftCreateCall(msg, ownEmail, ownName, bodyText) {
  const raw = buildRaw({
    from: ownEmail ? { name: ownName, email: ownEmail } : undefined, to: { name: msg.from.name, email: msg.from.email }, subject: replySubject(msg.subject), text: bodyText,
    inReplyTo: msg.messageId || undefined, references: [msg.references, msg.messageId].filter(Boolean).join(' ') || undefined,
  });
  return { kind: 'draft_create', method: 'POST', url: `${GM}/drafts`, body: { message: { raw: b64url(Buffer.from(raw)), threadId: msg.threadId } } };
}
function sendCall(ownEmail, subject, text, html) {
  const raw = buildRaw({ from: { name: 'AI inbox agent', email: ownEmail }, to: { email: ownEmail }, subject, text, html });
  return { kind: 'send', method: 'POST', url: `${GM}/messages/send`, body: { raw: b64url(Buffer.from(raw)) } };
}
// Test feeder: users.messages.insert with INBOX+UNREAD
function insertCall(rfc822) { return { method: 'POST', url: `${GM}/messages?internalDateSource=receivedTime`, body: { raw: b64url(Buffer.from(rfc822)), labelIds: ['INBOX', 'UNREAD'] } }; }

module.exports = { GM, planLabels, labelCreateBody, modifyLabelsCall, draftCreateCall, sendCall, insertCall };
