const { addDays, addBusinessDays } = require('./dates');
// Routing: classification -> plan. Pure function, no I/O, so every rule is unit-tested.
const CATEGORY_LABEL_PREFIX = 'ai/';
const LABEL_PROCESSED = 'ai/processed';
const LABEL_HUMAN = 'needs-human';

function routeFor(category, confidence, minConfidence) {
  if (category === 'other' || confidence < minConfidence) return 'human';
  if (category === 'question' || category === 'objection') return 'qa';
  return category; // interested | not_now | referral | unsubscribe | out_of_office | bounce
}

/**
 * c: { today:'YYYY-MM-DD', minConfidence:0.7, followUpDays:90, stageMeetingRequested:'<id>', closedStageIds:[...],
 *      contact:{id,email,name}, companyId, deals:[{id, stage}], messageId }
 */
function decide(cls, c) {
  const minConf = c.minConfidence == null ? 0.7 : c.minConfidence;
  const route = routeFor(cls.category, cls.confidence, minConf);
  const plan = {
    route, category: cls.category, confidence: cls.confidence,
    needsHuman: route === 'human', needsSlots: false, draftKind: null,
    contactProps: { reply_category: cls.category, last_reply_summary: String(cls.summary || '').slice(0, 500) },
    task: null, deal: null, referral: null,
    labels: [CATEGORY_LABEL_PREFIX + cls.category, LABEL_PROCESSED],
  };
  const name = (c.contact && c.contact.name) || (c.contact && c.contact.email) || 'the sender';
  if (route === 'human') plan.labels.push(LABEL_HUMAN);

  switch (route) {
    case 'interested': {
      plan.needsSlots = true; plan.draftKind = 'interested';
      const open = (c.deals || []).find((d) => !(c.closedStageIds || []).includes(d.stage));
      if (open) { if (open.stage !== c.stageMeetingRequested) plan.deal = { action: 'move', id: open.id, stage: c.stageMeetingRequested }; else plan.deal = { action: 'keep', id: open.id }; }
      else plan.deal = { action: 'create', stage: c.stageMeetingRequested, name: `${c.companyName || name} - inbound reply` };
      plan.task = { subject: `Review draft and confirm meeting with ${name}`, dueDays: 1, body: 'Interested reply. A draft with three proposed slots is waiting in the Gmail thread. Review and send it.' };
      break;
    }
    case 'qa':
      plan.draftKind = cls.category; // question | objection
      plan.task = { subject: `Review draft answer to ${name} (${cls.category})`, dueDays: 1, body: `${cls.category === 'question' ? 'Question' : 'Objection'}: ${cls.question || cls.summary}. A grounded draft is in the Gmail thread; items marked "I'll confirm" need your input.` };
      break;
    case 'not_now': {
      plan.draftKind = 'not_now';
      const when = cls.return_date || addDays(c.today, c.followUpDays == null ? 90 : c.followUpDays);
      plan.contactProps.next_follow_up = when; plan.followUpSource = cls.return_date ? 'stated' : 'default';
      break;
    }
    case 'referral':
      plan.draftKind = 'referral';
      if (cls.referral && cls.referral.email) plan.referral = { name: cls.referral.name, email: cls.referral.email };
      else { plan.task = { subject: `Find contact for referral from ${name}`, dueDays: 2, body: `${name} pointed us to ${(cls.referral && cls.referral.name) || 'someone else'} without an email address. Look them up and add them.` }; }
      break;
    case 'unsubscribe':
      plan.contactProps.do_not_contact = 'true';
      break;
    case 'out_of_office':
      if (cls.return_date) { plan.contactProps.next_follow_up = addBusinessDays(cls.return_date, 1); plan.followUpSource = 'return+1bd'; }
      break;
    case 'bounce':
      plan.contactProps.email_invalid = 'true';
      break;
    case 'human':
      plan.task = { subject: `Needs a human: reply from ${name}`, dueDays: 1, body: `Category ${cls.category} at confidence ${Number(cls.confidence).toFixed(2)} (${cls.category === 'other' ? 'other' : 'below threshold'}). Summary: ${cls.summary}` };
      break;
  }
  return plan;
}

module.exports = { CATEGORY_LABEL_PREFIX, LABEL_PROCESSED, LABEL_HUMAN, routeFor, decide };
