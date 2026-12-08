// Rule-based fallback classifier, used only when the LLM fails twice (outage, quota, invalid JSON).
// Strong, unambiguous signals get 0.8; everything weaker is capped at 0.6 so the router sends it to a human.
const RULE_PATTERNS = {
  bounce: /(delivery status notification|undeliverable|mail delivery (subsystem|failed)|address not found|user unknown|no such user|mailbox (unavailable|full|not found)|550[ -]5\.\d\.\d|returned mail|wasn['’]t delivered|nicht zugestellt|non remis|no se pudo entregar)/i,
  unsubscribe: /(unsubscribe|remove me|take me off|stop (emailing|contacting|sending)|do not (contact|email)|don['’]t (contact|email) me|opt[- ]?out|delete my (data|details)|gdpr|how did you get my|abmelden|aus (ihrem|dem) verteiler|ne me contactez plus|desinscri|darme de baja|n[ãa]o quero receber)/i,
  out_of_office: /(out of (the )?office|on (annual )?leave|on vacation|on holiday|auto[- ]?reply|automatic reply|away from (my )?(desk|email)|currently away|limited access to (my )?email|abwesenheit|nicht im b[uü]ro|absent du bureau|fuera de la oficina|ticket (number|#)|we have received your (message|request))/i,
  referral: /(not the right person|wrong person|better person|reach out to|talk to|speak (to|with)|forwarded (this|your)|cc['’]?ing|looping in|loop in|the person you want)/i,
  interested: /(let['’]s (talk|chat|schedule|set up|book)|happy to (chat|talk|jump)|book (a )?(call|time|meeting)|send (me )?(some )?(times|availability)|sounds (good|interesting)|i['’]?m interested|demo|free (on|this|next)|calendar link|treffen wir uns|gerne.*gespr[aä]ch|volontiers|me interesa)/i,
  not_now: /(not (right )?now|not a (good )?(time|priority)|circle back|ping me (in|after)|reach out (again )?(in|after)|follow up (in|after|next)|check back|next (quarter|year)|after (the )?(summer|holidays|q[1-4])|bad timing|budget (freeze|is locked)|later this year)/i,
  objection: /(already (use|have|work)|we use|too expensive|can['’]t afford|no budget|not interested|no thanks|not a fit|in-house|compliance|security (team|policy)|don['’]t (need|trust)|we(['’]re| are) (happy|good|set) with)/i,
  question: /(\?|how (much|does|do|can)|what (is|are|does)|pricing|price|cost|integrat|do you (support|have|offer)|is it (gdpr|soc)|wie viel|combien|cu[aá]nto)/i,
};
const ORDER = ['bounce', 'unsubscribe', 'out_of_office', 'referral', 'interested', 'not_now', 'objection', 'question'];
const STRONG = new Set(['bounce', 'unsubscribe', 'out_of_office']);

function rulesClassify(msg, refDate, parseDateText) {
  const text = `${msg.subject || ''}\n${msg.body || ''}`;
  const head = String(msg.body || '').split(/\n(?:on .{5,80} wrote:|>|-----original|von:|from:)/i)[0]; // reply part only
  const auto = String((msg.headers || {})['auto-submitted'] || '').toLowerCase();
  let category = 'other'; let confidence = 0.4; let hit = null;
  if (/auto-replied|auto-generated/.test(auto) && !isBounceLike(msg, head)) { category = 'out_of_office'; confidence = 0.8; hit = 'auto-submitted header'; }
  else {
    for (const c of ORDER) {
      const re = RULE_PATTERNS[c];
      const scope = (c === 'bounce' ? text : c === 'out_of_office' ? text : head + '\n' + (msg.subject || ''));
      if (re.test(scope)) { category = c; hit = c; confidence = STRONG.has(c) ? 0.8 : 0.6; break; }
    }
  }
  if (category === 'bounce' && !/mailer-daemon|postmaster/i.test(msg.from.email) && !/delivery status|undeliverable/i.test(msg.subject || '')) confidence = 0.6;
  let return_date = null;
  if ((category === 'out_of_office' || category === 'not_now') && parseDateText) { const p = parseDateText(head, refDate); if (p) return_date = p.date; }
  const email = (head.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).map((s) => s.toLowerCase()).find((e) => e !== msg.from.email);
  const referral = category === 'referral' && email ? { name: null, email } : { name: null, email: null };
  const q = (head.match(/[^.?!\n]*\?/) || [null])[0];
  return {
    category, confidence, summary: `Rule-based fallback (${hit || 'no rule matched'}); LLM unavailable. Subject: ${String(msg.subject || '').slice(0, 120)}`,
    referral, return_date, proposed_times: [], question: q ? q.trim() : null,
  };
}
function isBounceLike(msg, head) { return RULE_PATTERNS.bounce.test(`${msg.subject}\n${head}`); }

module.exports = { RULE_PATTERNS, rulesClassify };
