// Draft finalisation: grounding checks, "I'll confirm" enforcement and safe templates when the model fails.
const CONFIRM_PHRASE = "I'll confirm";

// Figures a draft states (prices, percentages, counts with units) that are not in the KB, the prospect's email or the allowed text.
function ungroundedFigures(body, kb, allowedText) {
  const hay = `${kb}\n${allowedText || ''}`.toLowerCase();
  const re = /[$€£]\s?\d[\d,.]*(?:\s?[km]\b)?|\d[\d,.]*\s?%|\d[\d,.]*\s?(?:percent|usd|eur|gbp|dollars|euros|per month|\/month|per seat|\/seat|days?|hours?|weeks?|users?|seats?|emails?|replies|messages?)\b/gi;
  const found = (String(body).match(re) || []).map((s) => s.trim().replace(/[.,]+$/, ''));
  // durations are not claims about the product; everything else must be in the KB, the slots or the prospect's own email
  return found.filter((f) => !hay.includes(f.toLowerCase())).filter((f) => !/^\d+\s?(?:days?|hours?|weeks?)$/i.test(f));
}
function templateDraft(kind, x) {
  const hi = `Hi ${x.firstName || 'there'},\n\n`; const bye = `\n\nBest,\n${x.signer}`;
  switch (kind) {
    case 'interested': if (!(x.slots || []).length) return `${hi}Thanks for getting back to me, glad this is relevant. Could you send me a couple of times that suit you this week or next? I'll make it work.${bye}`;
      return `${hi}Thanks for getting back to me, glad this is relevant. Here are three times that work on my side:\n\n${(x.slots || []).map((s) => '- ' + s).join('\n')}\n\nDoes one of them suit you? If not, send me a couple of times that do and I'll make it work.${bye}`;
    case 'question': return `${hi}Thanks for the question. ${CONFIRM_PHRASE} the details and get back to you shortly; happy to jump on a short call if that is easier.${bye}`;
    case 'objection': return `${hi}Thanks for being direct about this, that is useful to know. ${CONFIRM_PHRASE} the specific point you raised and come back with a concrete answer. If it is not a fit, no hard feelings.${bye}`;
    case 'not_now': return `${hi}Understood, and thanks for letting me know. I will check back ${x.followUp ? 'around ' + x.followUp : 'later in the year'}. If anything changes before then, just reply here.${bye}`;
    case 'referral': return `${hi}Thank you for pointing me in the right direction${x.referralName ? ', I will reach out to ' + x.referralName : ''}. Much appreciated.${bye}`;
    default: return null;
  }
}
/**
 * x: {kind, llm:{body,confirm_needed}|null, kb, firstName, signer, slots:[label], followUp, prospectText}
 * returns {body, source:'llm'|'template', flags:[...]}
 */
function finalizeDraft(x) {
  const flags = [];
  if (!x.llm) { flags.push('llm-unavailable'); return { body: templateDraft(x.kind, x), source: 'template', flags }; }
  let body = x.llm.body.replace(/\r\n/g, '\n');
  const bad = ungroundedFigures(body, x.kb, `${x.prospectText || ''}\n${(x.slots || []).join('\n')}\n${x.followUp || ''}`);
  if (bad.length) { flags.push('ungrounded-figures: ' + bad.join(', ')); return { body: templateDraft(x.kind, x), source: 'template', flags }; }
  if (/\b(sent|booked|scheduled)\b[^.]*\b(invite|meeting|call)\b/i.test(body) && x.kind !== 'interested') flags.push('claims-action');
  if (x.llm.confirm_needed && !body.includes(CONFIRM_PHRASE) && !/ll confirm/i.test(body)) { body += `\n\nOn the points I am not certain about, ${CONFIRM_PHRASE} and get back to you.`; flags.push('confirm-appended'); }
  if (x.kind === 'interested' && x.slots && x.slots.length) {
    const missing = x.slots.filter((s) => !body.includes(s));
    if (missing.length) { body += `\n\nTimes that work on my side:\n${x.slots.map((s) => '- ' + s).join('\n')}`; flags.push('slots-appended'); }
  }
  if (!new RegExp(String(x.signer).split(' ')[0]).test(body.slice(-120))) { body += `\n\nBest,\n${x.signer}`; flags.push('signature-appended'); }
  return { body, source: 'llm', flags };
}

module.exports = { CONFIRM_PHRASE, ungroundedFigures, templateDraft, finalizeDraft };
