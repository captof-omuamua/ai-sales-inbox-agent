#!/usr/bin/env node
// Validates eval/replies.jsonl. Exports validate(rows) -> { errors: string[], stats: {...} }. CLI exits 1 on errors.
const fs = require('fs');
const path = require('path');

const CATEGORIES = ['interested', 'question', 'objection', 'not_now', 'referral', 'unsubscribe', 'out_of_office', 'bounce', 'other'];
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[A-Za-z]{2,}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (s) => ISO_DATE.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;

function loadRows(file = path.join(__dirname, 'replies.jsonl')) {
  return fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
}

function validate(rows) {
  const errors = [];
  const ids = new Set(), emails = new Set();
  const byCat = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
  for (const r of rows) {
    const where = r.id || '(no id)';
    const e = (m) => errors.push(`${where}: ${m}`);
    if (!/^r\d{3}$/.test(r.id || '')) e('bad id');
    if (ids.has(r.id)) e('duplicate id'); ids.add(r.id);
    if (!EMAIL.test(r.from_email || '')) e('bad from_email');
    if (emails.has((r.from_email || '').toLowerCase())) e('duplicate from_email'); emails.add((r.from_email || '').toLowerCase());
    if (!/@example\.(com|org|net)$/.test(r.from_email || '')) e('from_email must be example.com/org/net');
    if (typeof r.body !== 'string' || !r.body.trim()) e('empty body');
    if (typeof r.subject !== 'string') e('subject missing');
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(r.received_at || '')) e('bad received_at');
    if (!r.lang) e('lang missing');
    const g = r.gold;
    if (!g) { e('gold missing'); continue; }
    if (!CATEGORIES.includes(g.category)) e('bad category ' + g.category); else byCat[g.category]++;
    if (g.return_date !== null && !validDate(g.return_date)) e('bad return_date');
    if (!Array.isArray(g.proposed_dates) || !g.proposed_dates.every(validDate)) e('bad proposed_dates');
    if (typeof g.has_question !== 'boolean') e('has_question must be boolean');
    if (g.referral !== null) {
      if (!g.referral || typeof g.referral.name !== 'string' || !g.referral.name) e('referral.name missing');
      if (g.referral && g.referral.email !== null && !EMAIL.test(g.referral.email)) e('bad referral email');
    }
    if (g.failed_recipient !== null && !EMAIL.test(g.failed_recipient)) e('bad failed_recipient');
    if (g.failed_recipient && g.category !== 'bounce') e('failed_recipient only for bounce');
    if (g.category === 'bounce' && !g.failed_recipient) e('bounce needs failed_recipient');
    if (g.category === 'referral' && !g.referral) e('referral category needs gold.referral');
    if (typeof r.ambiguous !== 'boolean') e('ambiguous must be boolean');
    if (r.ambiguous) {
      if (!r.alt_category || !CATEGORIES.includes(r.alt_category) || r.alt_category === g.category) e('ambiguous needs a different valid alt_category');
      if (!r.ambiguity_note) e('ambiguous needs ambiguity_note');
    } else if (r.alt_category || r.ambiguity_note) e('alt_category/ambiguity_note set on a non-ambiguous row');
    if (!Array.isArray(r.tags)) e('tags must be an array');
  }
  const stats = {
    rows: rows.length,
    by_category: byCat,
    non_english: rows.filter((r) => r.lang !== 'en').length,
    ambiguous: rows.filter((r) => r.ambiguous).length,
    e2e: rows.filter((r) => (r.tags || []).includes('e2e')).length,
  };
  return { errors, stats };
}

module.exports = { validate, loadRows, CATEGORIES };

if (require.main === module) {
  const { errors, stats } = validate(loadRows());
  console.log(JSON.stringify(stats, null, 2));
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log('OK');
}
