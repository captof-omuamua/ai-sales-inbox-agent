// Classification schema: the single definition used by the workflow, the eval runner and the tests.
const CATEGORIES = ['interested', 'question', 'objection', 'not_now', 'referral', 'unsubscribe', 'out_of_office', 'bounce', 'other'];
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DT_RE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

// Remove a markdown code fence or leading/trailing prose around a JSON object, then parse.
function parseJsonLoose(text) {
  if (text && typeof text === 'object') return text;
  let s = String(text == null ? '' : text).trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1].trim();
  try { return JSON.parse(s); } catch (e) { /* try to cut out the outermost object */ }
  const a = s.indexOf('{'); const b = s.lastIndexOf('}');
  if (a >= 0 && b > a) return JSON.parse(s.slice(a, b + 1));
  throw new Error('no JSON object found in model output');
}

function isRealDate(s) {
  if (!ISO_DATE_RE.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}

// Strict validation. Returns { ok, errors[], value } where value is a normalised copy (only when ok).
function validateClassification(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, errors: ['output is not a JSON object'], value: null };
  const allowed = ['category', 'confidence', 'summary', 'referral', 'return_date', 'proposed_times', 'question'];
  for (const k of Object.keys(raw)) if (!allowed.includes(k)) errors.push(`unexpected key "${k}"`);
  if (!CATEGORIES.includes(raw.category)) errors.push(`category must be one of ${CATEGORIES.join('|')}, got ${JSON.stringify(raw.category)}`);
  if (typeof raw.confidence !== 'number' || !isFinite(raw.confidence) || raw.confidence < 0 || raw.confidence > 1) errors.push('confidence must be a number between 0 and 1');
  if (typeof raw.summary !== 'string' || !raw.summary.trim()) errors.push('summary must be a non-empty string');
  else if (raw.summary.length > 400) errors.push('summary longer than 400 characters');
  const ref = raw.referral;
  let referral = { name: null, email: null };
  if (ref === null || ref === undefined) { /* allowed: no referral */ } else if (typeof ref !== 'object' || Array.isArray(ref)) errors.push('referral must be an object {name,email}');
  else {
    for (const k of ['name', 'email']) if (ref[k] !== null && ref[k] !== undefined && typeof ref[k] !== 'string') errors.push(`referral.${k} must be string or null`);
    const email = typeof ref.email === 'string' && ref.email.trim() ? ref.email.trim() : null;
    if (email && !EMAIL_RE.test(email)) errors.push('referral.email is not a valid email address');
    referral = { name: typeof ref.name === 'string' && ref.name.trim() ? ref.name.trim() : null, email: email ? email.toLowerCase() : null };
  }
  if (raw.return_date !== null && raw.return_date !== undefined && !(typeof raw.return_date === 'string' && isRealDate(raw.return_date))) errors.push('return_date must be YYYY-MM-DD or null');
  if (raw.proposed_times !== undefined && raw.proposed_times !== null) {
    if (!Array.isArray(raw.proposed_times) || raw.proposed_times.some((t) => typeof t !== 'string' || !ISO_DT_RE.test(t))) errors.push('proposed_times must be an array of ISO 8601 date or datetime strings');
  }
  if (raw.question !== null && raw.question !== undefined && typeof raw.question !== 'string') errors.push('question must be string or null');
  if (errors.length) return { ok: false, errors, value: null };
  return {
    ok: true, errors: [],
    value: {
      category: raw.category,
      confidence: raw.confidence,
      summary: raw.summary.trim(),
      referral,
      return_date: raw.return_date || null,
      proposed_times: Array.isArray(raw.proposed_times) ? raw.proposed_times.slice(0, 5) : [],
      question: typeof raw.question === 'string' && raw.question.trim() ? raw.question.trim() : null,
    },
  };
}

// The draft-writer output schema {body, confirm_needed}
function validateDraft(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object') return { ok: false, errors: ['not an object'], value: null };
  if (typeof raw.body !== 'string' || raw.body.trim().length < 20) errors.push('body must be a string of at least 20 characters');
  else if (raw.body.length > 2500) errors.push('body longer than 2500 characters');
  if (raw.confirm_needed !== undefined && typeof raw.confirm_needed !== 'boolean') errors.push('confirm_needed must be boolean');
  if (errors.length) return { ok: false, errors, value: null };
  return { ok: true, errors: [], value: { body: raw.body.trim(), confirm_needed: !!raw.confirm_needed } };
}

// The opener output of workflow 01.
function validateOpener(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object') return { ok: false, errors: ['not an object'], value: null };
  if (typeof raw.opener !== 'string' || !raw.opener.trim()) errors.push('opener must be a non-empty string');
  if (typeof raw.angle !== 'string') errors.push('angle must be a string');
  if (typeof raw.confidence !== 'number' || raw.confidence < 0 || raw.confidence > 1) errors.push('confidence must be a number between 0 and 1');
  if (typeof raw.evidence_quote !== 'string') errors.push('evidence_quote must be a string');
  if (errors.length) return { ok: false, errors, value: null };
  return { ok: true, errors: [], value: { opener: raw.opener.trim(), angle: raw.angle.trim(), confidence: raw.confidence, evidence_quote: raw.evidence_quote.trim() } };
}

module.exports = { CATEGORIES, EMAIL_RE, parseJsonLoose, isRealDate, validateClassification, validateDraft, validateOpener };
