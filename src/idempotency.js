// Idempotency by Gmail message id. State lives in the workflow static data (survives restarts) and is capped.
const MAX_KEYS = 3000;
function messageKey(id) { return `gmail:${id}`; }
function loadSet(staticData) { return new Set((staticData && staticData.processed) || []); }
function isProcessed(staticData, id) { return !!id && loadSet(staticData).has(messageKey(id)); }
function markProcessed(staticData, id) {
  const list = (staticData.processed ||= []);
  const k = messageKey(id);
  if (!list.includes(k)) list.push(k);
  while (list.length > MAX_KEYS) list.shift();
  return staticData;
}
// A stable key for external writes (HubSpot note / task body markers), so a retry can detect its own earlier write.
function actionKey(messageId, action) { return `msg:${messageId}:${action}`; }
module.exports = { MAX_KEYS, messageKey, loadSet, isProcessed, markProcessed, actionKey };
